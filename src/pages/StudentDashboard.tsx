import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActionBox } from "@/components/ActionBox";
import { StudentChatbot } from "@/components/StudentChatbot";
import { AttendanceView } from "@/components/AttendanceView";
import { AssignmentView } from "@/components/AssignmentView";
import { TimetableView } from "@/components/TimetableView";
import { 
  UserCheck, 
  FileText, 
  Brain, 
  Calendar, 
  BarChart3, 
  LogOut,
  Clock,
  BookOpen
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { 
  getStudentAttendance, 
  getStudentAssignments,
  getStudentTimetable
} from "@/services/dataService";

interface StudentDashboardProps {
  onLogout: () => void;
}

export const StudentDashboard = ({ onLogout }: StudentDashboardProps) => {
  const [currentTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [activeTab, setActiveTab] = useState("overview");
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { user, profile } = useAuth();
  
  useEffect(() => {
    if (user?.uid) {
      loadStudentData(user.uid);
    }
  }, [user?.uid]);
  
  const loadStudentData = async (userId: string) => {
    try {
      setLoading(true);
      const [attendanceData, assignmentsData, timetableData] = await Promise.all([
        getStudentAttendance(userId),
        getStudentAssignments(userId), 
        getStudentTimetable(userId)
      ]);
      
      setAttendanceRecords(attendanceData);
      setAssignments(assignmentsData);
      setTimetable(timetableData);
    } catch (error) {
      console.error('Error loading student data:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // Calculate stats
  const attendancePercentage = attendanceRecords.length > 0 
    ? Math.round((attendanceRecords.filter(r => r.status === 'Present').length / attendanceRecords.length) * 100)
    : 0;
  const pendingAssignments = assignments.filter(a => a.status === 'Pending').length;
  const nextClass = timetable.find(t => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'short' });
    const currentTime = now.toTimeString().slice(0, 5);
    return t.day === currentDay && currentTime < t.start_time;
  });
  
  const studentName = user?.email?.split('@')[0] || "Student";
  
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }
  
  const studentActions = [
    {
      icon: UserCheck,
      title: "My Attendance",
      description: `${attendancePercentage}% overall attendance`,
      variant: "primary" as const,
      onClick: () => setActiveTab("attendance")
    },
    {
      icon: FileText,
      title: "Assignments", 
      description: `${pendingAssignments} pending submissions`,
      variant: "default" as const,
      onClick: () => setActiveTab("assignments")
    },
    {
      icon: Brain,
      title: "AI Study Plan",
      description: "Get personalized recommendations",
      variant: "accent" as const,
      onClick: () => console.log("AI Study Plan clicked")
    },
    {
      icon: Calendar,
      title: "My Timetable",
      description: "Today's classes & schedule",
      variant: "default" as const,
      onClick: () => setActiveTab("timetable")
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">Welcome back, {studentName}</h1>
              <p className="text-sm text-muted-foreground">Student Dashboard • {currentTime}</p>
            </div>
            <Button variant="outline" onClick={onLogout} size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Overall Attendance</p>
                  <p className="text-2xl font-bold text-success">{attendancePercentage}%</p>
                </div>
                <Badge variant="secondary" className="bg-success/10 text-success">
                  {attendancePercentage >= 85 ? "Excellent" : attendancePercentage >= 75 ? "Good" : "Low"}
                </Badge>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Tasks</p>
                  <p className="text-2xl font-bold text-warning">{pendingAssignments}</p>
                </div>
                <Badge variant="secondary" className="bg-warning/10 text-warning">
                  {pendingAssignments > 0 ? "Due Soon" : "All Clear"}
                </Badge>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Next Class</p>
                  <p className="text-2xl font-bold text-primary">
                    {nextClass ? nextClass.start_time : "None"}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {nextClass ? nextClass.course_code : "Free Day"}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="assignments">Assignments</TabsTrigger>
            <TabsTrigger value="timetable">Timetable</TabsTrigger>
            <TabsTrigger value="assistant">AI Assistant</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Actions */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                    <CardDescription>Access your most used features</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {studentActions.map((action, index) => (
                        <ActionBox
                          key={index}
                          icon={action.icon}
                          title={action.title}
                          description={action.description}
                          variant={action.variant}
                          onClick={action.onClick}
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Activity */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                        <div className="w-5 h-5 text-success">
                          <UserCheck className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-sm">Attendance marked for today</p>
                          <p className="text-xs text-muted-foreground">Your attendance has been recorded</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date().toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* AI Assistant */}
              <div>
                <StudentChatbot studentId={user?.uid || ""} />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="attendance">
            <AttendanceView studentId={user?.uid || ""} />
          </TabsContent>

          <TabsContent value="assignments">
            <AssignmentView studentId={user?.uid || ""} />
          </TabsContent>

          <TabsContent value="timetable">
            <TimetableView semester={5} />
          </TabsContent>

          <TabsContent value="assistant">
            <StudentChatbot studentId={user?.id || ""} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};