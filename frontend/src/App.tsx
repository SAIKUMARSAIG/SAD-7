import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/components/theme-provider";
import YourGPTChatbot from "@/components/YourGPTChatbot";

// Layouts
import AdminLayout from "@/layouts/AdminLayout";
import TeacherLayout from "@/layouts/TeacherLayout";
import StudentLayout from "@/layouts/StudentLayout";

// Auth
import AdminLogin from "@/pages/auth/AdminLogin";
import TeacherLogin from "@/pages/auth/TeacherLogin";
import StudentLogin from "@/pages/auth/StudentLogin";

// Admin Pages
import AdminDashboard from "@/pages/admin/Dashboard";
import AdminStudentsPage from "@/pages/admin/Students";
import TeachersPage from "@/pages/admin/Teachers";
import ClassesPage from "@/pages/admin/Classes";
import AdminsPage from "@/pages/admin/Admins";
import AdminAuditLogs from "@/pages/admin/AuditLogs";
import AttendanceStatsPage from "@/pages/admin/AttendanceHistory";
import AdminTeacherAnalytics from "@/pages/admin/TeacherAnalytics";

// Teacher Pages
import TeacherDashboard from "@/pages/teacher/Dashboard";
import TeacherStudentsPage from "@/pages/teacher/Students";
import AttendanceSession from "@/pages/teacher/AttendanceSession";
import MyClasses from "@/pages/teacher/MyClasses";
import TeacherHistory from "@/pages/teacher/History";
import AttendanceReports from "@/pages/teacher/AttendanceReports";
import ManualAttendance from "@/pages/teacher/ManualAttendance";
import TeacherAnalytics from "@/pages/teacher/Analytics";

// Student Pages
import StudentDashboard from "@/pages/student/Dashboard";
import StudentAttendance from "@/pages/student/Attendance";
import StudentClasses from "@/pages/student/Classes";

// Landing
import IndexPage from "@/pages/Index";
import Profile from "@/pages/common/Profile";
import type { JSX } from "react";

// Protected Route Wrapper
const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
    const { isAuthenticated } = useAuth();
    if (!isAuthenticated) return <Navigate to="/login/admin" replace />;
    return children;
};

// Role Guard
const RoleGuard = ({ children, allowedRole }: { children: JSX.Element, allowedRole: string }) => {
     const { userRole } = useAuth();
     
     if (!userRole) return <div>Loading...</div>; // Or spinner
     if (userRole !== allowedRole) {
         // Redirect to their appropriate dashboard
         if (userRole === 'admin') return <Navigate to="/admin/dashboard" replace />;
         if (userRole === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
         if (userRole === 'student') return <Navigate to="/student/dashboard" replace />;
         return <Navigate to="/login/admin" replace />;
     }
     return children;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme" attribute="class" themes={['light', 'dark', 'high-contrast', 'glass']}>
            <YourGPTChatbot />
            <Routes>
            <Route path="/login/admin" element={<AdminLogin />} />
            <Route path="/login/teacher" element={<TeacherLogin />} />
            <Route path="/login/student" element={<StudentLogin />} />
            <Route path="/login" element={<Navigate to="/login/admin" replace />} />
            
            {/* Admin Routes */}
            <Route path="/admin" element={
                <ProtectedRoute>
                    <RoleGuard allowedRole="admin">
                        <AdminLayout />
                    </RoleGuard>
                </ProtectedRoute>
            }>
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="students" element={<AdminStudentsPage />} />
                <Route path="teachers" element={<TeachersPage />} />
                <Route path="admins" element={<AdminsPage />} />
                <Route path="classes" element={<ClassesPage />} />
                <Route path="attendance" element={<AttendanceStatsPage />} />
                <Route path="audit-logs" element={<AdminAuditLogs />} />
                <Route path="profile" element={<Profile />} />
                <Route path="teachers/:teacherId/analytics" element={<AdminTeacherAnalytics />} />
            </Route>

            {/* Teacher Routes */}
            <Route path="/teacher" element={
                <ProtectedRoute>
                    <RoleGuard allowedRole="teacher">
                        <TeacherLayout />
                    </RoleGuard>
                </ProtectedRoute>
            }>
                <Route path="dashboard" element={<TeacherDashboard />} />
                <Route path="classes" element={<MyClasses />} />
                <Route path="students" element={<TeacherStudentsPage />} />
                <Route path="attendance/start" element={<AttendanceSession />} />
                <Route path="attendance/recent" element={<TeacherHistory />} />
                <Route path="attendance/history" element={<TeacherHistory />} />
                <Route path="attendance/manual" element={<ManualAttendance />} />
                <Route path="analytics" element={<TeacherAnalytics />} />
                <Route path="reports" element={<AttendanceReports />} />
                <Route path="profile" element={<Profile />} />
            </Route>

            {/* Student Routes */}
            <Route path="/student" element={
                <ProtectedRoute>
                    <RoleGuard allowedRole="student">
                        <StudentLayout />
                    </RoleGuard>
                </ProtectedRoute>
            }>
                <Route path="dashboard" element={<StudentDashboard />} />
                <Route path="attendance" element={<StudentAttendance />} />
                <Route path="classes" element={<StudentClasses />} />
                <Route path="profile" element={<Profile />} />
            </Route>
            
            {/* Default Route -> Landing Page */}
            <Route path="/" element={<IndexPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
