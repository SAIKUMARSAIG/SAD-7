import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { User, Mail, Phone, Lock, Save, Camera, Shield, CheckCircle2, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Profile() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { logout } = useAuth();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        phone_number: "",
        password: ""
    });

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await api.get("/users/me");
            setUser(res.data);
            setFormData({
                full_name: res.data.full_name,
                email: res.data.email,
                phone_number: res.data.phone_number || "",
                password: ""
            });
        } catch (e) {
            console.error("Failed to fetch profile", e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setStatusMessage(null);
        try {
            const payload: any = {
                full_name: formData.full_name,
                email: formData.email,
                phone_number: formData.phone_number
            };
            if (formData.password) {
                payload.password = formData.password;
            }

            const res = await api.put("/users/me", payload);
            setUser(res.data);
            setStatusMessage({ type: 'success', text: "Profile updated successfully!" });
            
            // Clear password field
            setFormData(prev => ({ ...prev, password: "" }));
        } catch (e: any) {
             setStatusMessage({ type: 'error', text: e.response?.data?.detail || e.message || "Failed to update profile." });
        } finally {
            setIsSaving(false);
            // Hide success message after 3 seconds
            setTimeout(() => {
                if (statusMessage?.type === 'success') setStatusMessage(null);
            }, 3000);
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await api.post("/users/me/image", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            setUser(res.data);
            setStatusMessage({ type: 'success', text: "Profile photo updated!" });
        } catch(e: any) {
            setStatusMessage({ type: 'error', text: "Failed to upload image: " + (e.response?.data?.detail || e.message) });
        }
    };

    if (isLoading) {
        return (
            <div className="max-w-5xl mx-auto p-6 space-y-6">
                 <div className="space-y-2">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-64" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Skeleton className="h-80 w-full" />
                    <div className="md:col-span-2 space-y-6">
                        <Skeleton className="h-64 w-full" />
                        <Skeleton className="h-48 w-full" />
                    </div>
                </div>
            </div>
        );
    }

    const roleName = user?.role_id === 1 ? "System Administrator" : user?.role_id === 2 ? "Faculty Member" : "Student";
    const roleColor = user?.role_id === 1 ? "default" : user?.role_id === 2 ? "secondary" : "outline";

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500 pb-10">
             <div>
                <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
                <p className="text-muted-foreground mt-1">Manage your personal information and security preferences.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Column: Identity & Photo */}
                <div className="md:col-span-1 space-y-6">
                    <Card className="overflow-hidden border-border/50 shadow-md">
                        <div className="h-24 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent"></div>
                        <CardContent className="relative pt-0 text-center pb-8">
                            <div className="relative -mt-12 mb-4 inline-block group">
                                <Avatar className="h-24 w-24 border-4 border-background shadow-xl">
                                    <AvatarImage src={user?.profile_image ? `http://localhost:8000/${user.profile_image}` : undefined} className="object-cover" />
                                    <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
                                        {user?.full_name?.charAt(0) || "U"}
                                    </AvatarFallback>
                                </Avatar>
                                <label className="absolute bottom-0 right-0 p-1.5 bg-primary text-primary-foreground rounded-full shadow-lg cursor-pointer hover:bg-primary/90 transition-colors" title="Change Photo">
                                    <Camera size={14} />
                                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                </label>
                            </div>
                            
                            <div className="mb-4">
                                <h2 className="text-xl font-bold text-foreground">{user?.full_name}</h2>
                                <p className="text-sm text-muted-foreground break-all">{user?.email}</p>
                            </div>

                            <Badge variant={roleColor as "default" | "secondary" | "outline"} className="px-3 py-1 text-xs">
                                {roleName}
                            </Badge>

                            {user?.created_at && (
                                <p className="text-xs text-muted-foreground mt-6 pt-6 border-t">
                                    Member since {new Date(user.created_at).toLocaleDateString()}
                                </p>
                            )}
                        </CardContent>
                    </Card>

                     {/* Status Messages */}
                    {statusMessage && (
                        <div className={`p-4 rounded-lg flex items-start gap-3 text-sm animate-in slide-in-from-top-2 ${
                            statusMessage.type === 'success' ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 border border-green-200 dark:border-green-900' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 border border-red-200 dark:border-red-900'
                        }`}>
                            {statusMessage.type === 'success' ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
                            <p className="font-medium">{statusMessage.text}</p>
                        </div>
                    )}
                </div>

                {/* Right Column: Edit Forms */}
                <div className="md:col-span-2 space-y-6">
                    <form onSubmit={handleSubmit}>
                        <Card className="border-border/50 shadow-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <User size={18} className="text-primary" />
                                    Personal Information
                                </CardTitle>
                                <CardDescription>
                                    Update your contact details and public name.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Academic / Professional Info (ReadOnly) */}
                                {(user?.student_profile || user?.teacher_profile) && (
                                    <div className="p-4 bg-muted/40 rounded-lg border mb-4 space-y-3">
                                        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                            {user.student_profile ? "Academic Profile" : "Faculty Details"}
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {user.student_profile && (
                                                <>
                                                    <div>
                                                        <Label className="text-xs text-muted-foreground">Roll Number</Label>
                                                        <p className="font-mono font-medium">{user.student_profile.roll_number}</p>
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs text-muted-foreground">Department</Label>
                                                        <p className="font-medium">{user.student_profile.department}</p>
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs text-muted-foreground">Batch Year</Label>
                                                        <p className="font-medium">{user.student_profile.batch_year}</p>
                                                    </div>
                                                </>
                                            )}
                                            {user.teacher_profile && (
                                                 <>
                                                    <div>
                                                        <Label className="text-xs text-muted-foreground">Department</Label>
                                                        <p className="font-medium">{user.teacher_profile.department}</p>
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs text-muted-foreground">Designation</Label>
                                                        <p className="font-medium">{user.teacher_profile.designation || "Faculty Member"}</p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )}
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="full_name">Full Name</Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                id="full_name"
                                                className="pl-9"
                                                value={formData.full_name} 
                                                onChange={e => setFormData({...formData, full_name: e.target.value})} 
                                                required 
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Phone Number</Label>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                id="phone"
                                                className="pl-9"
                                                value={formData.phone_number} 
                                                onChange={e => setFormData({...formData, phone_number: e.target.value})} 
                                                placeholder="+1 (555) 000-0000"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email Address</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input 
                                            id="email"
                                            className="pl-9"
                                            type="email"
                                            value={formData.email} 
                                            onChange={e => setFormData({...formData, email: e.target.value})} 
                                            required 
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/50 shadow-sm mt-6">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <Shield size={18} className="text-primary" />
                                    Security
                                </CardTitle>
                                <CardDescription>
                                    Manage your password and account security.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="password">New Password</Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input 
                                            id="password"
                                            className="pl-9"
                                            type="password"
                                            value={formData.password} 
                                            onChange={e => setFormData({...formData, password: e.target.value})} 
                                            placeholder="Leave blank to keep current password"
                                        />
                                    </div>
                                    <p className="text-[0.8rem] text-muted-foreground">
                                        Must be at least 8 characters long.
                                    </p>
                                </div>
                            </CardContent>
                            <CardFooter className="flex justify-end border-t bg-muted/20 px-6 py-4">
                                <Button type="submit" disabled={isSaving} className="min-w-[120px]">
                                    {isSaving ? (
                                        <>
                                            <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-background border-t-transparent" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={16} className="mr-2" /> Save Changes
                                        </>
                                    )}
                                </Button>
                            </CardFooter>
                        </Card>
                    </form>
                </div>
            </div>
        </div>
    );
}
