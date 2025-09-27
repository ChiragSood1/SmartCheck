import React from "react";
import { Auth } from "@/components/Auth";
import { StudentDashboard } from "@/pages/StudentDashboard";
import { TeacherDashboard } from "@/pages/TeacherDashboard";
import { AdminDashboard } from "@/pages/AdminDashboard";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

const Index = () => {
  const { user, profile, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Show auth form if not authenticated
  if (!user || !profile) {
    return <Auth onAuthSuccess={() => window.location.reload()} />;
  }

  // Show appropriate dashboard based on role
  switch (profile.role) {
    case "student":
      return <StudentDashboard onLogout={signOut} />;
    case "teacher":
      return <TeacherDashboard onLogout={signOut} teacherName="Dr. Esha Khanna" />;
    case "admin":
      return <AdminDashboard onLogout={signOut} adminName="Admin" />;
    default:
      return <Auth onAuthSuccess={() => window.location.reload()} />;
  }
};

export default Index;
