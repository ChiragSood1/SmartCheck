import { useState } from "react";
import { 
  UserCheck, 
  BarChart3, 
  QrCode, 
  Brain, 
  Calendar, 
  FileText,
  Settings,
  MapPin,
  Users,
  BookOpen,
  Clock,
  TrendingUp
} from "lucide-react";
import { ActionBox } from "./ActionBox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Role = "student" | "teacher" | "admin";

interface RoleDashboardProps {
  defaultRole?: Role;
}

const roleData = {
  student: {
    title: "Student Dashboard",
    description: "Quick access to attendance, assignments, and AI-powered study recommendations",
    actions: [
      {
        icon: UserCheck,
        title: "My Attendance",
        description: "View attendance status and scan QR codes",
        variant: "primary" as const
      },
      {
        icon: FileText,
        title: "Pending Assignments", 
        description: "Track and submit your assignments",
        variant: "default" as const
      },
      {
        icon: Brain,
        title: "AI Study Plan",
        description: "Get personalized recommendations for today",
        variant: "accent" as const
      },
      {
        icon: Calendar,
        title: "My Timetable",
        description: "View today's classes and free periods",
        variant: "default" as const
      },
      {
        icon: BarChart3,
        title: "Performance",
        description: "Track your academic progress",
        variant: "default" as const
      }
    ]
  },
  teacher: {
    title: "Teacher Dashboard", 
    description: "Manage classes, take attendance, and monitor student progress",
    actions: [
      {
        icon: QrCode,
        title: "Start QR Rollcall",
        description: "Generate QR code for class attendance",
        variant: "primary" as const
      },
      {
        icon: BarChart3,
        title: "Class Analytics",
        description: "View attendance trends and insights",
        variant: "default" as const
      },
      {
        icon: UserCheck,
        title: "Override Attendance",
        description: "Manually mark student attendance",
        variant: "default" as const
      },
      {
        icon: Users,
        title: "Manage Classes",
        description: "View and organize your classes",
        variant: "default" as const
      },
      {
        icon: FileText,
        title: "Assignment Review",
        description: "Review and grade submissions",
        variant: "default" as const
      }
    ]
  },
  admin: {
    title: "Admin Dashboard",
    description: "System overview, configuration, and institutional reports",
    actions: [
      {
        icon: TrendingUp,
        title: "School Overview", 
        description: "Institution-wide attendance and performance",
        variant: "primary" as const
      },
      {
        icon: MapPin,
        title: "Manage Geo Zones",
        description: "Configure classroom geofencing",
        variant: "default" as const
      },
      {
        icon: BarChart3,
        title: "Reports",
        description: "Generate detailed analytics reports", 
        variant: "default" as const
      },
      {
        icon: Settings,
        title: "System Settings",
        description: "Configure app preferences",
        variant: "default" as const
      },
      {
        icon: Users,
        title: "User Management",
        description: "Manage students, teachers, and staff",
        variant: "default" as const
      }
    ]
  }
};

const roleStats = {
  student: [
    { label: "Overall Attendance", value: "87%", status: "good" },
    { label: "Pending Assignments", value: "3", status: "warning" },
    { label: "Next Class", value: "10:30 AM", status: "info" }
  ],
  teacher: [
    { label: "Classes Today", value: "4", status: "info" },
    { label: "Avg. Attendance", value: "91%", status: "good" },
    { label: "Pending Reviews", value: "12", status: "warning" }
  ],
  admin: [
    { label: "Total Students", value: "1,247", status: "info" },
    { label: "Institution Avg.", value: "89%", status: "good" },
    { label: "Active Classes", value: "156", status: "info" }
  ]
};

export const RoleDashboard = ({ defaultRole = "student" }: RoleDashboardProps) => {
  const [activeRole, setActiveRole] = useState<Role>(defaultRole);

  const currentRole = roleData[activeRole];
  const currentStats = roleStats[activeRole];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "good": return "text-success";
      case "warning": return "text-warning";  
      case "error": return "text-destructive";
      default: return "text-primary";
    }
  };

  return (
    <div className="w-full space-y-8">
      {/* Role Selector */}
      <div className="flex justify-center">
        <div className="flex p-1 bg-muted rounded-lg">
          {(Object.keys(roleData) as Role[]).map((role) => (
            <Button
              key={role}
              variant={activeRole === role ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveRole(role)}
              className="capitalize"
            >
              {role}
            </Button>
          ))}
        </div>
      </div>

      {/* Dashboard Header */}
      <div className="text-center space-y-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{currentRole.title}</h2>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            {currentRole.description}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="flex justify-center gap-8 pt-4">
          {currentStats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className={`text-2xl font-bold ${getStatusColor(stat.status)}`}>
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Action Boxes */}
      <div className="action-boxes-container animate-fade-in">
        {currentRole.actions.map((action, index) => (
          <ActionBox
            key={index}
            icon={action.icon}
            title={action.title}
            description={action.description}
            variant={action.variant}
            onClick={() => console.log(`Clicked: ${action.title}`)}
          />
        ))}
      </div>

      {/* Role-specific Info */}
      <div className="mt-8 p-4 bg-muted/50 rounded-lg text-center">
        <p className="text-sm text-muted-foreground">
          {activeRole === "student" && "💡 Tip: Use QR codes for quick attendance marking"}
          {activeRole === "teacher" && "🎯 Pro tip: Generate QR codes 5 minutes before class starts"}
          {activeRole === "admin" && "📊 Monitor real-time attendance across all classrooms"}
        </p>
      </div>
    </div>
  );
};