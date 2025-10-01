import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, CheckCircle, XCircle, Clock, Users, UserCheck, UserX } from "lucide-react";
import { format } from "date-fns";

import { AttendanceScanner } from "@/components/AttendanceScanner";
import { auth, db } from '@/integrations/firebase/client';
import { doc, getDoc } from 'firebase/firestore';
import { captureFaceEmbedding, captureImageUrlEmbedding, cosineSimilarity } from '@/lib/face/faceClient';
import { getCurrentLocation, isInsideGeofence, haversineMeters } from '@/lib/geo/geo';
import { getStudentAttendance } from "@/services/dataService";
interface AttendanceViewProps {
  studentId: string;
}

interface FaceVerificationGateProps {
  onVerified: (result: { emb: number[] }) => void;
}

const FaceVerificationGate = ({ onVerified }: FaceVerificationGateProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const stopStream = () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach(t => t.stop());
  };

  const handleVerify = async () => {
    setBusy(true);
    setStatus('Starting verification...');
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not signed in');

      // Step 1: Face Verification
      setStatus('Requesting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (!videoRef.current) throw new Error('Camera not ready');
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setStatus('Detecting face...');
      const emb = await captureFaceEmbedding(videoRef.current);
      stopStream();
      if (!emb) throw new Error('No face detected. Adjust lighting and center your face.');

      setStatus('Matching face...');
      // Always use the student's reference photo for consistency
      // Try multiple collections/fields to match your setup (e.g., 'studetn photos')
      const { getStudentPhotoUrl } = await import('@/lib/face/photoUrl');
      const nameCandidate = user.displayName || (user.email ? user.email.split('@')[0] : undefined);
      const photoUrl = await getStudentPhotoUrl(user.uid, { studentName: nameCandidate, email: user.email || undefined });
      if (!photoUrl) throw new Error('Reference photo URL not found for student.');

      const authToken = await user.getIdToken();
      const enrolled = await captureImageUrlEmbedding(photoUrl, authToken);
      if (!enrolled) throw new Error('Could not process reference photo. Ensure it contains a clear face.');
      const sim = cosineSimilarity(emb, enrolled);
      if (!Number.isFinite(sim) || sim < 0.8) throw new Error('Face mismatch.');
      
      setStatus('Face verified.');
      onVerified({ emb });
    } catch (e: any) {
      setStatus(e.message || 'Verification failed');
    } finally {
      stopStream();
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <video ref={videoRef} style={{ width: 1, height: 1, opacity: 0, position: 'absolute', pointerEvents: 'none' }} muted />
      <div className="flex items-center gap-2">
        <Button disabled={busy} onClick={handleVerify}>Verify Face</Button>
        <span className="text-sm text-muted-foreground">{status}</span>
      </div>
    </div>
  );
};

interface GpsGateProps {
  selectedClassId: string;
  onVerified: (result: { loc: { lat: number; lng: number; accuracy: number }; distance: number }) => void;
}

const GpsGate = ({ selectedClassId, onVerified }: GpsGateProps) => {
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const handleVerify = async () => {
    setBusy(true);
    setStatus('Requesting location...');
    try {
      // Always request the user's location first
      const loc = await getCurrentLocation();

      // If a class is selected, perform a local pre-check against its geofence
      if (selectedClassId) {
        setStatus('Checking geofence for selected class...');
        const classSnap = await getDoc(doc(db, 'classes', selectedClassId));
        if (classSnap.exists()) {
          const { campusLat, campusLng } = classSnap.data() as any;
          // Use 25m as requested for proximity
          const radiusMeters = 25;
          const dist = haversineMeters(loc.lat, loc.lng, campusLat, campusLng);
          if (dist > radiusMeters + Math.max(0, loc.accuracy)) {
            setStatus(`Outside class geofence (~${Math.round(dist)}m). You can still continue; final check happens after scanning the QR.`);
          } else {
            setStatus('GPS looks good for the selected class.');
          }
          onVerified({ loc, distance: dist });
          return;
        }
      }

      // If no class selected or class not found, still proceed with captured location
      setStatus('Location captured. We will validate distance to the teacher after you scan the QR.');
      onVerified({ loc, distance: 0 });
    } catch (e: any) {
      setStatus(e.message || 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button disabled={busy} onClick={handleVerify}>Verify GPS</Button>
        <span className="text-sm text-muted-foreground">{status}</span>
      </div>
    </div>
  );
};

export const AttendanceView = ({ studentId }: AttendanceViewProps) => {
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [faceVerified, setFaceVerified] = useState(false);
  const [gpsOk, setGpsOk] = useState(false);
  const [embedding, setEmbedding] = useState<number[] | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);
  const [step, setStep] = useState(1);
  
  // Fetch attendance data
  useEffect(() => {
    const fetchAttendance = async () => {
      setLoading(true);
      const records = await getStudentAttendance(studentId);
      setAttendanceRecords(records);
      setLoading(false);
    };
    
    fetchAttendance();
  }, [studentId]);
  
  // Filter by course if selected
  const filteredRecords = selectedCourse === "all" 
    ? attendanceRecords 
    : attendanceRecords.filter(record => record.class_id === selectedCourse);
  
  // Filter by date if selected
  const displayRecords = selectedDate
    ? filteredRecords.filter(record => 
        format(new Date(record.date), 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
      )
    : filteredRecords.slice(0, 10); // Show last 10 records
  

  
  const getStatusBadge = (status: string) => {
    const variants = {
      Present: "default",
      Absent: "destructive", 
      Late: "secondary"
    } as const;
    
    return (
      <Badge variant={variants[status as keyof typeof variants] || "outline"}>
        {status}
      </Badge>
    );
  };
  
  const calculateStats = () => {
    const total = filteredRecords.length;
    const present = filteredRecords.filter(r => r.status === 'Present').length;
    const late = filteredRecords.filter(r => r.status === 'Late').length;
    const absent = filteredRecords.filter(r => r.status === 'Absent').length;
    
    return {
      total,
      present,
      late,
      absent,
      percentage: total > 0 ? Math.round(((present + late * 0.5) / total) * 100) : 0
    };
  };
  
  const stats = calculateStats();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Attendance Records</CardTitle>
            <CardDescription>View and filter your attendance history</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              {/* Course Filter */}
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  {/* Note: In real implementation, you'd fetch class list from API */}
                </SelectContent>
              </Select>

              {/* Date Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-[200px] justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              {/* Clear Filters */}
              {(selectedDate || selectedCourse !== "all") && (
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setSelectedDate(undefined);
                    setSelectedCourse("all");
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>

                      {/* Attendance Records */}
                      <div className="rounded-md border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Class</TableHead>
                              <TableHead>Date</TableHead>
                              <TableHead>Time</TableHead>
                              <TableHead className="text-right">Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {loading ? (
                              <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                  Loading attendance records...
                                </TableCell>
                              </TableRow>
                            ) : displayRecords.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                  No attendance records found for the selected filters.
                                </TableCell>
                              </TableRow>
                            ) : (
                              displayRecords.map((record) => (
                                <TableRow key={record.id}>
                                  <TableCell className="font-medium">{record.class_id}</TableCell>
                                  <TableCell>{format(new Date(record.date), "MMMM d, yyyy")}</TableCell>
                                  <TableCell>{record.timestamp ? format(new Date(record.timestamp), "h:mm a") : 'N/A'}</TableCell>
                                  <TableCell className="text-right">{getStatusBadge(record.status)}</TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </div>          </CardContent>
        </Card>
      </div>

      {/* Sidebar */}
      <div className="space-y-6">
        {/* Face + GPS Verification gate */}
        <Card>
          <CardHeader>
            <CardTitle>Verify to Attend</CardTitle>
            <CardDescription>Follow these steps to mark your attendance.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Stepper UI */}
            <div className="flex justify-between mb-4">
              <div className="text-center">
                <div className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center ${step >= 1 ? 'bg-primary text-white' : 'bg-muted'}`}>
                  {step > 1 ? <CheckCircle className="w-5 h-5" /> : 1}
                </div>
                <p className="text-xs mt-1">Face</p>
              </div>
              <div className="flex-1 h-px bg-muted my-4"></div>
              <div className="text-center">
                <div className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center ${step >= 2 ? 'bg-primary text-white' : 'bg-muted'}`}>
                  {step > 2 ? <CheckCircle className="w-5 h-5" /> : 2}
                </div>
                <p className="text-xs mt-1">GPS</p>
              </div>
              <div className="flex-1 h-px bg-muted my-4"></div>
              <div className="text-center">
                <div className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center ${step >= 3 ? 'bg-primary text-white' : 'bg-muted'}`}>
                  {step > 3 ? <CheckCircle className="w-5 h-5" /> : 3}
                </div>
                <p className="text-xs mt-1">QR Code</p>
              </div>
              <div className="flex-1 h-px bg-muted my-4"></div>
              <div className="text-center">
                <div className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center ${step >= 4 ? 'bg-success text-white' : 'bg-muted'}`}>
                  {step > 4 ? <CheckCircle className="w-5 h-5" /> : 4}
                </div>
                <p className="text-xs mt-1">Done</p>
              </div>
            </div>

            {step === 1 && (
              <FaceVerificationGate
                onVerified={({ emb }) => {
                  setEmbedding(emb);
                  setFaceVerified(true);
                  setStep(2); // Move to next step
                }}
              />
            )}

            {step === 2 && (
              <GpsGate
                selectedClassId={selectedCourse !== 'all' ? selectedCourse : ''}
                onVerified={({ loc, distance }) => {
                  setLocation(loc);
                  setDistance(distance);
                  setGpsOk(true);
                  setStep(3); // Move to next step
                }}
              />
            )}

            {step === 3 && (
              <AttendanceScanner 
                embedding={embedding ?? undefined} 
                location={location ?? undefined} 
                onSuccess={() => setStep(4)}
              />
            )}

            {step === 4 && (
              <div className="text-center">
                <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
                <p className="font-medium">Attendance Marked!</p>
                <p className="text-sm text-muted-foreground">You can now close this window.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Attendance Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Overall</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{stats.percentage}%</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Present</CardTitle>
              <UserCheck className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.present}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Late</CardTitle>
              <Clock className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">{stats.late}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Absent</CardTitle>
              <UserX className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{stats.absent}</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};