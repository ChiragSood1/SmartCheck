import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActionBox } from "@/components/ActionBox";
import { 
  TrendingUp, 
  MapPin, 
  BarChart3, 
  Settings, 
  Users, 
  LogOut,
  School,
  Calendar,
  AlertTriangle,
  FileText,
  Clock
} from "lucide-react";
import { 
  getOverallInstitutionStats,
  mockStudents,
  mockTeachers,
  mockCourses,
  mockAttendance,
  mockAssignments,
  getNotificationsByRole
} from "@/data/mockData";
import { AdminClassGeofenceEditor } from "@/components/AdminClassGeofenceEditor";

interface AdminDashboardProps {
  onLogout: () => void;
  adminName?: string;
}

export const AdminDashboard = ({ onLogout, adminName = "Ms. Priya Patel" }: AdminDashboardProps) => {
  const [activeTab, setActiveTab] = useState("overview");
  
  const institutionStats = getOverallInstitutionStats();
  const notifications = getNotificationsByRole("admin");
  
  // Calculate additional stats
  const lowAttendanceClasses = mockCourses.filter(course => {
    const courseAttendance = mockAttendance.filter(a => a.course_id === course.id);
    const presentCount = courseAttendance.filter(a => a.status === 'present').length;
    const percentage = courseAttendance.length > 0 ? (presentCount / courseAttendance.length) * 100 : 0;
    return percentage < 75;
  });
  
  const systemHealth = {
    attendance: 98,
    ai: 100,
    database: 85,
    mobile: 95
  };
  
  const adminActions = [
    {
      icon: TrendingUp,
      title: "School Overview", 
      description: "Institution-wide analytics",
      variant: "primary" as const,
      onClick: () => setActiveTab("analytics")
    },
    {
      icon: Users,
      title: "User Management",
      description: "Manage students & teachers",
      variant: "default" as const,
      onClick: () => setActiveTab("users")
    },
    {
      icon: BarChart3,
      title: "Reports",
      description: "Generate detailed analytics", 
      variant: "default" as const,
      onClick: () => setActiveTab("reports")
    },
    {
      icon: Settings,
      title: "System Settings",
      description: "Configure app preferences",
      variant: "default" as const,
      onClick: () => setActiveTab("settings")
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">Administrator Panel</h1>
              <p className="text-sm text-muted-foreground">Welcome, {adminName} • System Management</p>
            </div>
            <Button variant="outline" onClick={onLogout} size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* System Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Students</p>
                  <p className="text-2xl font-bold text-primary">{institutionStats.totalStudents}</p>
                </div>
                <Users className="w-8 h-8 text-primary/20" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Teachers</p>
                  <p className="text-2xl font-bold text-accent">{institutionStats.totalTeachers}</p>
                </div>
                <School className="w-8 h-8 text-accent/20" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Institution Avg.</p>
                  <p className="text-2xl font-bold text-success">{institutionStats.overallAttendance}%</p>
                </div>
                <TrendingUp className="w-8 h-8 text-success/20" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Classes</p>
                  <p className="text-2xl font-bold text-warning">{institutionStats.totalCourses}</p>
                </div>
                <Calendar className="w-8 h-8 text-warning/20" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Admin Actions */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle>Administrative Tools</CardTitle>
                    <CardDescription>Manage your institution</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {adminActions.map((action, index) => (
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
              </div>

              {/* System Status & Alerts */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>System Status</CardTitle>
                    <CardDescription>Real-time system health monitoring</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Object.entries(systemHealth).map(([system, health]) => (
                        <div key={system} className={`p-4 rounded-lg border ${
                          health >= 95 ? 'bg-success/5 border-success/20' :
                          health >= 85 ? 'bg-warning/5 border-warning/20' :
                          'bg-destructive/5 border-destructive/20'
                        }`}>
                          <div className="flex items-center gap-2 mb-2">
                            <div className={`w-2 h-2 rounded-full animate-pulse ${
                              health >= 95 ? 'bg-success' :
                              health >= 85 ? 'bg-warning' :
                              'bg-destructive'
                            }`} />
                            <span className="font-medium text-sm capitalize">{system} System</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{health}% operational</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Alerts</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {notifications.slice(0, 5).map((notification) => (
                        <div key={notification.id} className={`flex items-start gap-3 p-3 rounded-lg border ${
                          notification.type === 'warning' ? 'bg-warning/5 border-warning/20' :
                          notification.type === 'error' ? 'bg-destructive/5 border-destructive/20' :
                          notification.type === 'success' ? 'bg-success/5 border-success/20' :
                          'bg-muted/50'
                        }`}>
                          <div className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                            notification.type === 'warning' ? 'text-warning' :
                            notification.type === 'error' ? 'text-destructive' :
                            notification.type === 'success' ? 'text-success' :
                            'text-primary'
                          }`}>
                            {notification.type === 'warning' ? <AlertTriangle className="w-5 h-5" /> :
                             notification.type === 'success' ? <TrendingUp className="w-5 h-5" /> :
                             <FileText className="w-5 h-5" />}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-sm">{notification.title}</p>
                            <p className="text-xs text-muted-foreground">{notification.message}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(notification.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Students ({mockStudents.length})</CardTitle>
                  <CardDescription>Manage student accounts</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockStudents.slice(0, 5).map((student) => (
                      <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{student.name}</p>
                          <p className="text-sm text-muted-foreground">{student.enrollment_id} • {student.department}</p>
                        </div>
                        <Badge variant="outline">Year {student.year}</Badge>
                      </div>
                    ))}
                    <Button variant="outline" className="w-full">View All Students</Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Teachers ({mockTeachers.length})</CardTitle>
                  <CardDescription>Manage teacher accounts</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockTeachers.map((teacher) => (
                      <div key={teacher.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{teacher.name}</p>
                          <p className="text-sm text-muted-foreground">{teacher.employee_id} • {teacher.department}</p>
                        </div>
                        <Badge variant="outline">{teacher.subjects.length} courses</Badge>
                      </div>
                    ))}
                    <Button variant="outline" className="w-full">View All Teachers</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Attendance Analytics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-primary">{institutionStats.overallAttendance}%</p>
                      <p className="text-sm text-muted-foreground">Overall Institution Average</p>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium">Low Attendance Courses</h4>
                      {lowAttendanceClasses.length === 0 ? (
                        <p className="text-sm text-muted-foreground">All courses have good attendance!</p>
                      ) : (
                        lowAttendanceClasses.map((course) => (
                          <div key={course.id} className="flex items-center justify-between p-2 bg-warning/5 rounded">
                            <span className="text-sm">{course.code}</span>
                            <Badge variant="secondary">Below 75%</Badge>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Course Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold">{mockCourses.length}</p>
                        <p className="text-sm text-muted-foreground">Total Courses</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold">{mockAssignments.length}</p>
                        <p className="text-sm text-muted-foreground">Assignments</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium">Courses by Department</h4>
                      {Array.from(new Set(mockCourses.map(c => c.department))).map((dept) => (
                        <div key={dept} className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">{dept}</span>
                          <Badge variant="outline">
                            {mockCourses.filter(c => c.department === dept).length} courses
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Configuration</CardTitle>
                <CardDescription>Manage application settings</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold">Attendance Settings</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardContent className="p-4">
                          <h4 className="font-medium mb-2">Minimum Attendance Threshold</h4>
                          <p className="text-2xl font-bold text-primary">75%</p>
                          <p className="text-sm text-muted-foreground">Required for semester completion</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4">
                          <h4 className="font-medium mb-2">QR Code Validity</h4>
                          <p className="text-2xl font-bold text-primary">5 min</p>
                          <p className="text-sm text-muted-foreground">Before expiration</p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold">Notification Settings</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">Low Attendance Alerts</p>
                          <p className="text-sm text-muted-foreground">Notify when course attendance drops below threshold</p>
                        </div>
                        <Badge variant="default">Enabled</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">Assignment Reminders</p>
                          <p className="text-sm text-muted-foreground">Send reminders for pending assignments</p>
                        </div>
                        <Badge variant="default">Enabled</Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Class Geofence Configuration</CardTitle>
                <CardDescription>Set campus coordinates and radius for a class</CardDescription>
              </CardHeader>
              <CardContent>
                <AdminClassGeofenceEditor />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};