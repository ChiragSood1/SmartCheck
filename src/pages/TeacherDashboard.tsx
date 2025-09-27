import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ActionBox } from "@/components/ActionBox";
import { LiveAttendanceDemo } from "@/components/LiveAttendanceDemo";
import { 
  QrCode, 
  BarChart3, 
  UserCheck, 
  Users, 
  FileText, 
  LogOut,
  Clock,
  TrendingUp,
  CheckCircle,
  XCircle
} from "lucide-react";
import { TeacherSessionQR } from "@/components/TeacherSessionQR";
import { 
  getTeacherById, 
  getTeacherCourses, 
  getCourseAttendance, 
  mockStudents,
  mockAssignments,
  mockAttendance,
  mockCourses
} from "@/data/mockData";

interface TeacherDashboardProps {
  onLogout: () => void;
  teacherName?: string;
}

export const TeacherDashboard = ({ onLogout, teacherName = "Dr. Rajesh Kumar" }: TeacherDashboardProps) => {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  
  // Mock teacher ID - in real app this would come from auth
  const teacherId = "1";
  const teacher = getTeacherById(teacherId);
  const teacherCourses = getTeacherCourses(teacherId);
  const pendingAssignments = mockAssignments.filter(a => 
    teacherCourses.some(c => c.id === a.course_id) && a.status === "submitted"
  ).length;
  
  const getClassesToday = () => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    // Mock today's classes for the teacher
    return [
      { course: "CS101", time: "09:30", room: "A-204", status: "completed" },
      { course: "CS201", time: "11:30", room: "B-101", status: "upcoming" },
      { course: "CS301", time: "14:00", room: "C-205", status: "upcoming" }
    ];
  };
  
  const todaysClasses = getClassesToday();
  const totalStudents = mockStudents.filter(s => 
    teacherCourses.some(c => c.semester === s.semester)
  ).length;
  
  // Calculate average attendance for teacher's courses
  const teacherAttendance = mockAttendance.filter(a => 
    teacherCourses.some(c => c.id === a.course_id)
  );
  const avgAttendance = teacherAttendance.length > 0 
    ? Math.round((teacherAttendance.filter(a => a.status === 'present').length / teacherAttendance.length) * 100)
    : 0;
  
  const teacherActions = [
    {
      icon: QrCode,
      title: "Start QR Rollcall",
      description: "Generate QR for class attendance",
      variant: "primary" as const,
      onClick: () => setActiveTab("attendance")
    },
    {
      icon: BarChart3,
      title: "Class Analytics",
      description: "View attendance trends",
      variant: "default" as const,
      onClick: () => setActiveTab("analytics")
    },
    {
      icon: UserCheck,
      title: "Override Attendance",
      description: "Manually mark students",
      variant: "default" as const,
      onClick: () => setActiveTab("attendance")
    },
    {
      icon: FileText,
      title: "Assignment Review",
      description: `${pendingAssignments} submissions pending`,
      variant: "default" as const,
      onClick: () => setActiveTab("assignments")
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">Welcome, {teacherName}</h1>
              <p className="text-sm text-muted-foreground">Teacher Dashboard • Computer Science Department</p>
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Classes Today</p>
                  <p className="text-2xl font-bold text-primary">{todaysClasses.length}</p>
                </div>
                <Clock className="w-8 h-8 text-primary/20" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg. Attendance</p>
                  <p className="text-2xl font-bold text-success">{avgAttendance}%</p>
                </div>
                <TrendingUp className="w-8 h-8 text-success/20" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Students</p>
                  <p className="text-2xl font-bold text-accent">{totalStudents}</p>
                </div>
                <Users className="w-8 h-8 text-accent/20" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Reviews</p>
                  <p className="text-2xl font-bold text-warning">{pendingAssignments}</p>
                </div>
                <FileText className="w-8 h-8 text-warning/20" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="assignments">Assignments</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Quick Actions */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                    <CardDescription>Manage your classes efficiently</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {teacherActions.map((action, index) => (
                        <ActionBox
                          key={index}
                          icon={action.icon}
                          title={action.title}
                          description={action.description}
                          variant={action.variant}
                          onClick={action.onClick}
                          className="w-full"
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Today's Schedule */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>Today's Schedule</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {todaysClasses.map((classItem, index) => (
                        <div key={index} className={`flex items-center justify-between p-3 rounded-lg ${
                          classItem.status === 'completed' ? 'bg-success/5 border-l-4 border-success' :
                          classItem.status === 'active' ? 'bg-primary/5 border-l-4 border-primary' :
                          'bg-muted/50'
                        }`}>
                          <div>
                            <p className="font-medium text-sm">{classItem.course}</p>
                            <p className="text-xs text-muted-foreground">Room {classItem.room}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium">{classItem.time}</p>
                            <Badge 
                              variant={classItem.status === 'completed' ? 'default' : 'outline'} 
                              className="text-xs"
                            >
                              {classItem.status === 'completed' ? 'Completed' : 
                               classItem.status === 'active' ? 'Active' : 'Upcoming'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Live Attendance */}
              <div className="lg:col-span-2">
                <LiveAttendanceDemo />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="attendance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Class Attendance Management</CardTitle>
                <CardDescription>Mark attendance and manage student records</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a course" />
                    </SelectTrigger>
                    <SelectContent>
                      {teacherCourses.map((course) => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.code} - {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {selectedCourse && (
                    <div className="space-y-4">
                      {/* QR Rollcall */}
                      <Card>
                        <CardHeader>
                          <CardTitle>QR Rollcall</CardTitle>
                          <CardDescription>Generate a dynamic QR for students to scan. Valid for a short time.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <TeacherSessionQR classId={selectedCourse} />
                        </CardContent>
                      </Card>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                          <CardContent className="p-4 text-center">
                            <p className="text-2xl font-bold text-success">
                              {getCourseAttendance(selectedCourse).filter(a => a.status === 'present').length}
                            </p>
                            <p className="text-sm text-muted-foreground">Present Today</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="p-4 text-center">
                            <p className="text-2xl font-bold text-warning">
                              {getCourseAttendance(selectedCourse).filter(a => a.status === 'late').length}
                            </p>
                            <p className="text-sm text-muted-foreground">Late</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="p-4 text-center">
                            <p className="text-2xl font-bold text-destructive">
                              {getCourseAttendance(selectedCourse).filter(a => a.status === 'absent').length}
                            </p>
                            <p className="text-sm text-muted-foreground">Absent</p>
                          </CardContent>
                        </Card>
                      </div>

                      <Card>
                        <CardHeader>
                          <CardTitle>Student List</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {mockStudents.slice(0, 8).map((student) => {
                              const attendance = getCourseAttendance(selectedCourse).find(a => a.student_id === student.id);
                              return (
                                <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                                  <div>
                                    <p className="font-medium">{student.name}</p>
                                    <p className="text-sm text-muted-foreground">{student.enrollment_id}</p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {attendance ? (
                                      <Badge variant={
                                        attendance.status === 'present' ? 'default' :
                                        attendance.status === 'late' ? 'secondary' : 'destructive'
                                      }>
                                        {attendance.status}
                                      </Badge>
                                    ) : (
                                      <div className="flex gap-1">
                                        <Button size="sm" variant="outline">
                                          <CheckCircle className="w-4 h-4" />
                                        </Button>
                                        <Button size="sm" variant="outline">
                                          <XCircle className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assignments" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Assignment Management</CardTitle>
                <CardDescription>Review submissions and provide feedback</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockAssignments
                    .filter(a => teacherCourses.some(c => c.id === a.course_id))
                    .map((assignment) => (
                      <Card key={assignment.id}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold">{assignment.title}</h3>
                              <p className="text-sm text-muted-foreground">{assignment.course_name}</p>
                              <p className="text-sm text-muted-foreground mt-1">{assignment.description}</p>
                              <div className="flex items-center gap-4 mt-2 text-sm">
                                <span>Due: {new Date(assignment.due_date).toLocaleDateString()}</span>
                                <span>Max Marks: {assignment.max_marks}</span>
                              </div>
                            </div>
                            <Badge variant={
                              assignment.status === 'graded' ? 'default' :
                              assignment.status === 'submitted' ? 'secondary' : 'outline'
                            }>
                              {assignment.status}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Class Analytics</CardTitle>
                <CardDescription>Performance insights and trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold">Attendance Trends</h3>
                    {teacherCourses.map((course) => {
                      const courseAttendance = getCourseAttendance(course.id);
                      const presentCount = courseAttendance.filter(a => a.status === 'present').length;
                      const percentage = courseAttendance.length > 0 ? (presentCount / courseAttendance.length) * 100 : 0;
                      
                      return (
                        <div key={course.id} className="p-3 border rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium">{course.code}</span>
                            <span className="text-sm">{Math.round(percentage)}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div 
                              className="bg-primary h-2 rounded-full" 
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="font-semibold">Assignment Statistics</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <Card>
                        <CardContent className="p-4 text-center">
                          <p className="text-xl font-bold text-primary">
                            {mockAssignments.filter(a => teacherCourses.some(c => c.id === a.course_id)).length}
                          </p>
                          <p className="text-sm text-muted-foreground">Total</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4 text-center">
                          <p className="text-xl font-bold text-warning">{pendingAssignments}</p>
                          <p className="text-sm text-muted-foreground">Pending</p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};