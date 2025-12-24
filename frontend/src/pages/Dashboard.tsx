import { useAuth } from "@/context/AuthContext";
import AdminDashboard from "@/pages/admin/Dashboard";
import TeacherDashboard from "@/pages/teacher/Dashboard";
import StudentDashboard from "@/pages/student/Dashboard";

export default function Dashboard() {
    const { userRole } = useAuth();
    
    if (userRole === 'teacher') return <TeacherDashboard />;
    if (userRole === 'admin') return <AdminDashboard />;
    return <StudentDashboard />; // Default
}
