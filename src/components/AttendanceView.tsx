import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, CheckCircle, XCircle, Clock } from "lucide-react";
import { format } from "date-fns";
import { LocationVerificationCard } from "./LocationVerificationCard";
import { AttendanceScanner } from "@/components/AttendanceScanner";
import { auth, db } from '@/integrations/firebase/client';
import { doc, getDoc } from 'firebase/firestore';
import { captureFaceEmbedding, captureImageUrlEmbedding, cosineSimilarity } from '@/lib/face/faceClient';
import { getCurrentLocation, isInsideGeofence, haversineMeters } from '@/lib/geo/geo';
import { getStudentAttendance } from "@/services/dataService";
interface AttendanceViewProps {
  studentId: string;
}

interface FaceGpsGateProps {
  selectedClassId: string;
  onVerified: (result: { emb: number[]; loc: { lat: number; lng: number; accuracy: number }; distance: number }) => void;
}

const FaceGpsGate = ({ selectedClassId, onVerified }: FaceGpsGateProps) => {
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

      // Step 1: GPS Validation
      if (!selectedClassId) throw new Error('Select a class to validate GPS.');

      setStatus('Getting location...');
      const loc = await getCurrentLocation();
      const classSnap = await getDoc(doc(db, 'classes', selectedClassId));
      if (!classSnap.exists()) throw new Error('Class not found');
      const { campusLat, campusLng, radiusMeters = 50 } = classSnap.data() as any;
      const dist = haversineMeters(loc.lat, loc.lng, campusLat, campusLng);
      if (dist > radiusMeters + Math.max(0, loc.accuracy)) throw new Error(`Outside geofence (${Math.round(dist)}m)`);

      setStatus('GPS verified. Starting face verification...');

      // Step 2: Face Verification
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
      const profSnap = await getDoc(doc(db, 'profiles', user.uid));
      let enrolled = profSnap.data()?.faceEmbedding as number[] | undefined;

      // Fallback: if no enrolled embedding, try student's reference photo URL
      if (!enrolled) {
        const studentSnap = await getDoc(doc(db, 'students', user.uid));
        const photoUrl = studentSnap.exists() ? (studentSnap.data() as any)?.photoUrl as string | undefined : undefined;
        if (photoUrl) {
          setStatus('No enrolled face. Using reference photo...');
          const refEmb = await captureImageUrlEmbedding(photoUrl);
          if (refEmb) {
            enrolled = refEmb;
          }
        }
      }
      if (!enrolled) throw new Error('No enrolled face found. Ask admin to enroll or add a reference photo.');
      const sim = cosineSimilarity(emb, enrolled);
      if (!Number.isFinite(sim) || sim < 0.8) throw new Error('Face mismatch.');

      setStatus('GPS + Face verified. You can scan the QR now.');
      onVerified({ emb, loc, distance: dist });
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
  const [scanActive, setScanActive] = useState(false);
  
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
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Present':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'Absent':
        return <XCircle className="w-4 h-4 text-destructive" />;
      case 'Late':
        return <Clock className="w-4 h-4 text-warning" />;
      default:
        return null;
    }
  };
  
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
    <div className="space-y-6">
      {/* Face + GPS Verification gate */}
      <div className="mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Verify to Attend</CardTitle>
            <CardDescription>1) Verify GPS location, 2) Verify face, 3) Scan QR</CardDescription>
          </CardHeader>
          <CardContent>
            <FaceGpsGate
              selectedClassId={selectedCourse !== 'all' ? selectedCourse : ''}
              onVerified={({ emb, loc, distance }) => {
                setEmbedding(emb);
                setLocation(loc);
                setDistance(distance);
                setFaceVerified(true);
                setGpsOk(true);
              }}
            />

            <div className="mt-4 flex items-center gap-3">
              <button
                className="px-3 py-2 border rounded disabled:opacity-50"
                disabled={!(faceVerified && gpsOk)}
                onClick={() => setScanActive(true)}
              >
                Scan QR
              </button>
              <div className="text-sm text-muted-foreground">
                {faceVerified ? 'Face OK' : 'Face not verified'} • {gpsOk ? `GPS OK${distance != null ? ` (${Math.round(distance)}m)` : ''}` : 'GPS pending'}
              </div>
            </div>

            {scanActive && (
              <div className="mt-4">
                <AttendanceScanner embedding={embedding ?? undefined} location={location ?? undefined} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attendance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-success">{stats.percentage}%</p>
              <p className="text-sm text-muted-foreground">Overall</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{stats.present}</p>
              <p className="text-sm text-muted-foreground">Present</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-warning">{stats.late}</p>
              <p className="text-sm text-muted-foreground">Late</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-destructive">{stats.absent}</p>
              <p className="text-sm text-muted-foreground">Absent</p>
            </div>
          </CardContent>
        </Card>
      </div>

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
          <div className="space-y-3">
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading attendance records...
              </div>
            ) : displayRecords.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No attendance records found for the selected filters.
              </div>
            ) : (
              displayRecords.map((record) => (
                <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(record.status)}
                    <div>
                      <p className="font-medium">Class ID: {record.class_id}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(record.date), "MMMM d, yyyy")} at {record.timestamp ? format(new Date(record.timestamp), "h:mm a") : 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(record.status)}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};