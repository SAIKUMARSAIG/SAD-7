import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Mail, Lock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";

export default function TeacherLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      params.append("username", email);
      params.append("password", password);
      
      const response = await api.post("/auth/login", params);
      const token = response.data.access_token;
      
      // Decode token to verify role
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.role !== 'teacher') {
            throw new Error("Access Denied: You are not a registered teacher.");
        }
        await login(token);
        navigate("/teacher/dashboard");
      } catch (roleError: any) {
          setError(roleError.message || "Authentication failed");
          setIsLoading(false);
          return;
      }
    } catch (err: any) {
      console.error(err);
      setError("Invalid teacher credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4 relative overflow-hidden transition-colors duration-300">
      
      {/* Background Decor */}
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-primary/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-primary/5 blur-3xl pointer-events-none" />

      <div className="absolute top-4 left-4 md:top-8 md:left-8 z-10">
          <Button variant="ghost" onClick={() => navigate("/")} className="gap-2 hover:bg-white/50 dark:hover:bg-black/50 transition-colors">
              <ArrowLeft size={16} /> <span className="hidden sm:inline">Back to Home</span><span className="sm:hidden">Back</span>
          </Button>
      </div>
      
      <Card className="w-full max-w-lg shadow-2xl border-border bg-card/80 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-500 mx-4 sm:mx-0">
        <CardHeader className="space-y-1 text-center pb-6 pt-8 md:pb-8 md:pt-10">
            <div className="mx-auto flex items-center justify-center mb-6 transform hover:scale-105 transition-transform duration-300">
                <img src="/logo.svg" alt="Teacher Portal Logo" className="w-20 h-20 shadow-lg rounded-2xl" />
            </div>
          <CardTitle className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Teacher Portal</CardTitle>
          <CardDescription className="text-sm md:text-base text-muted-foreground max-w-sm mx-auto">
            Welcome back, Professor. Please enter your credentials to continue.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 md:px-8 pb-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="font-medium text-foreground/80">Faculty Email</Label>
              <div className="relative group">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="email" 
                  placeholder="teacher@smartattend.edu" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required
                  className="pl-10 h-11 bg-background/50 border-input focus:border-primary transition-all font-medium"
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="font-medium text-foreground/80">Password</Label>
              </div>
              <div className="relative group">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••"
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required
                  className="pl-10 pr-10 h-11 bg-background/50 border-input focus:border-primary transition-all font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
                <div className="flex items-center gap-3 text-sm text-destructive bg-destructive/10 p-3 rounded-md border border-destructive/20 animate-in slide-in-from-top-1">
                    <AlertCircle size={18} className="shrink-0" />
                    <p className="font-medium">{error}</p>
                </div>
            )}
            
            <Button type="submit" className="w-full h-12 text-base font-semibold shadow-lg shadow-primary/20 transition-all hover:scale-[1.01]" disabled={isLoading}>
              {isLoading ? (
                  <div className="flex items-center gap-2">
                       <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                       Verifying...
                  </div>
              ) : "Sign In to Dashboard"}
            </Button>
          </form>
        </CardContent>
        <div className="h-px bg-border/50 w-full" />
        <CardFooter className="flex flex-col gap-4 py-6 bg-muted/30">
            <div className="text-center text-sm text-muted-foreground mb-2">
                Not a teacher? Access other portals:
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 w-full">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary transition-colors" onClick={() => navigate("/login/student")}>
                    Student Portal
                </Button>
                <div className="hidden sm:block h-4 w-px bg-border" />
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary transition-colors" onClick={() => navigate("/login/admin")}>
                    Admin Portal
                </Button>
            </div>
        </CardFooter>
      </Card>
      
      {/* Footer Branding */}
      <div className="absolute bottom-6 text-center w-full text-xs text-muted-foreground opacity-60">
        &copy; 2024 SmartAttend System. Secure Faculty Access.
      </div>
    </div>
  );
}
