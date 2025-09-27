import { useState, useEffect } from "react";
import { Users, MapPin, QrCode, Clock, Wifi } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Student {
  id: string;
  name: string;
  rollNumber: string;
  status: "present" | "absent" | "late";
  timestamp?: string;
  method?: "qr" | "gps" | "manual";
}

const demoStudents: Student[] = [
  { id: "1", name: "Arjun Kumar", rollNumber: "CS2021001", status: "present", timestamp: "09:32 AM", method: "qr" },
  { id: "2", name: "Priya Singh", rollNumber: "CS2021002", status: "present", timestamp: "09:31 AM", method: "qr" },
  { id: "3", name: "Rahul Sharma", rollNumber: "CS2021003", status: "late", timestamp: "09:42 AM", method: "gps" },
  { id: "4", name: "Anita Patel", rollNumber: "CS2021004", status: "present", timestamp: "09:33 AM", method: "qr" },
  { id: "5", name: "Vikram Joshi", rollNumber: "CS2021005", status: "absent" },
  { id: "6", name: "Sneha Gupta", rollNumber: "CS2021006", status: "present", timestamp: "09:35 AM", method: "qr" },
];

export const LiveAttendanceDemo = () => {
  const [students, setStudents] = useState(demoStudents);
  const [isLive, setIsLive] = useState(true);
  const [newScanAnimation, setNewScanAnimation] = useState<string | null>(null);

  // Simulate live updates
  useEffect(() => {
    if (!isLive) return;

    const interval = setInterval(() => {
      setStudents(prev => {
        const absent = prev.filter(s => s.status === "absent");
        if (absent.length === 0) return prev;
        
        const randomAbsent = absent[Math.floor(Math.random() * absent.length)];
        const newStatus = Math.random() > 0.7 ? "late" : "present";
        
        setNewScanAnimation(randomAbsent.id);
        setTimeout(() => setNewScanAnimation(null), 1000);
        
        return prev.map(s => 
          s.id === randomAbsent.id 
            ? { 
                ...s, 
                status: newStatus as "present" | "late",
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                method: "qr" as const
              }
            : s
        );
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [isLive]);

  const presentCount = students.filter(s => s.status === "present").length;
  const lateCount = students.filter(s => s.status === "late").length;
  const absentCount = students.filter(s => s.status === "absent").length;
  const totalCount = students.length;

  const getStatusIcon = (method?: string) => {
    switch (method) {
      case "qr": return <QrCode className="w-3 h-3" />;
      case "gps": return <MapPin className="w-3 h-3" />;
      case "manual": return <Users className="w-3 h-3" />;
      default: return null;
    }
  };

  return (
    <div className="dashboard-card">
      <div className="dashboard-card-header">
        <div>
          <h3 className="dashboard-card-title">CS101 - Data Structures</h3>
          <p className="text-sm text-muted-foreground">Room: A-204 • 9:30 AM - 10:30 AM</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-success">
            <Wifi className="w-4 h-4" />
            <span className="text-sm font-medium">Live</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => setIsLive(!isLive)}>
            {isLive ? "Pause" : "Resume"}
          </Button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="attendance-stat">
          <div className="attendance-stat-number text-success">{presentCount}</div>
          <div className="attendance-stat-label">Present</div>
        </div>
        <div className="attendance-stat">
          <div className="attendance-stat-number text-warning">{lateCount}</div>
          <div className="attendance-stat-label">Late</div>
        </div>
        <div className="attendance-stat">
          <div className="attendance-stat-number text-destructive">{absentCount}</div>
          <div className="attendance-stat-label">Absent</div>
        </div>
        <div className="attendance-stat">
          <div className="attendance-stat-number">{totalCount}</div>
          <div className="attendance-stat-label">Total</div>
        </div>
      </div>

      {/* Student List */}
      <div className="space-y-2">
        <h4 className="font-medium text-sm text-muted-foreground mb-3">Student Attendance</h4>
        {students.map((student) => (
          <div 
            key={student.id} 
            className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-300 ${
              newScanAnimation === student.id 
                ? "border-success bg-success/10 scale-[1.02]" 
                : "border-border bg-card"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`status-dot ${
                student.status === "present" ? "status-present" : 
                student.status === "late" ? "status-late" : 
                "status-absent"
              }`} />
              <div>
                <div className="font-medium text-sm">{student.name}</div>
                <div className="text-xs text-muted-foreground">{student.rollNumber}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {student.timestamp && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {getStatusIcon(student.method)}
                  <Clock className="w-3 h-3" />
                  {student.timestamp}
                </div>
              )}
              <Badge variant={
                student.status === "present" ? "default" :
                student.status === "late" ? "secondary" :
                "outline"
              }>
                {student.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="flex-1">
            <QrCode className="w-4 h-4 mr-2" />
            Generate QR
          </Button>
          <Button size="sm" variant="outline" className="flex-1">
            Manual Override
          </Button>
        </div>
      </div>
    </div>
  );
};