import { useAuth } from "@/context/AuthContext";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { 
    LayoutDashboard, 
    Users, 
    BookOpen, 
    LogOut, 
    FileText, 
    ShieldAlert,

    Settings,
    ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ModeToggle } from "@/components/mode-toggle";

export default function AdminLayout() {
  const { logout, user } = useAuth(); // Assuming user object is available
  const navigate = useNavigate();
  const location = useLocation();


  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
      { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/teachers", label: "Manage Teachers", icon: Users },
      // Only show Manage Admins to Root Admin
      ...(user?.email === "saigudipati9000@gmail.com" ? [{ href: "/admin/admins", label: "Manage Admins", icon: ShieldCheck }] : []),
      { href: "/admin/classes", label: "Manage Classes", icon: BookOpen },
      { href: "/admin/attendance", label: "Attendance Records", icon: FileText },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: ShieldAlert },
    { href: "/admin/profile", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar - Desktop Only */}
      <aside className="hidden lg:flex w-64 bg-card/60 backdrop-blur-xl border-r border-border/50 shadow-lg flex-col z-30">
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="p-6 flex items-center justify-between">
                <div>
                   <div className="flex items-center gap-2 mb-1">
                        <img src="/logo.svg" alt="Logo" className="h-8 w-8" />
                        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                                SmartAttend
                        </h1>
                   </div>
                   <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider font-semibold">Admin Panel</p>
                </div>
            </div>
            
            {/* Nav Items */}
            <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => (
                    <Link 
                        key={item.href}
                        to={item.href} 
                        className={cn(
                            "flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group",
                            location.pathname === item.href 
                                ? "bg-primary/10 text-primary shadow-sm" 
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                    >
                        <item.icon size={20} className={cn(
                            "transition-colors",
                            location.pathname === item.href ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                        )} />
                        <span className="font-medium">{item.label}</span>
                    </Link>
                ))}
            </nav>

            {/* Footer User Profile */}
            <div className="p-4 border-t bg-muted/50">
                <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-3 px-2 overflow-hidden">
                        <Avatar className="h-9 w-9 border border-border">
                            <AvatarImage src={user?.profile_image ? `http://localhost:8000/${user.profile_image}` : `https://ui-avatars.com/api/?name=${user?.full_name || 'Admin'}&background=0D8ABC&color=fff`} />
                            <AvatarFallback>A</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{user?.full_name || "System Admin"}</p>
                            <p className="text-xs text-muted-foreground truncate">{user?.email || "admin@example.com"}</p>
                        </div>
                    </div>
                     <ModeToggle />
                </div>
                <Button variant="outline" className="w-full text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive" onClick={handleLogout}>
                    <LogOut size={16} className="mr-2" />
                    Sign Out
                </Button>
            </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
          {/* Top Header - Mobile Only */}
          <header className="bg-card/60 backdrop-blur-xl border-b border-border/50 lg:hidden px-4 py-3 flex items-center justify-between shadow-sm sticky top-0 z-40">
              <div>
                  <h1 className="font-bold text-lg bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    SmartAttend
                  </h1>
              </div>
              <div className="flex items-center gap-2">
                  <ModeToggle />
                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive/80 hover:bg-destructive/10" onClick={handleLogout}>
                      <LogOut size={20} />
                  </Button>
              </div>
          </header>

          <main className="flex-1 overflow-auto p-4 md:p-8 relative pb-20 lg:pb-8">
                <Outlet />
          </main>

          {/* Bottom Navigation - Mobile Only */}
          <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card/60 backdrop-blur-xl border-t border-border/50 h-16 safe-area-pb overflow-x-auto no-scrollbar">
            <div className="flex items-center h-full min-w-full px-2 justify-between gap-1">
                {navItems.map((item) => (
                    <Link 
                        key={item.href}
                        to={item.href}
                        className={cn(
                            "flex flex-col items-center justify-center min-w-[64px] h-full space-y-1 px-1",
                            location.pathname === item.href 
                                ? "text-primary" 
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        <item.icon size={20} className={cn(
                            location.pathname === item.href ? "fill-current" : ""
                        )} />
                        <span className="text-[10px] font-medium text-center truncate w-full">{item.label}</span>
                    </Link>
                ))}
            </div>
          </nav>
      </div>
    </div>
  );
}
