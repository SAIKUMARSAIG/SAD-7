import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pencil, Trash2, Plus, Users, Search, BarChart2 } from "lucide-react";

export default function ManageTeachers() {
    const navigate = useNavigate();
    const [teachers, setTeachers] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [form, setForm] = useState({
        email: "",
        password: "", // Handled by backend
        full_name: "",
        phone_number: "",
        department: "CS",
        designation: "Assistant Professor"
    });

    const [editingId, setEditingId] = useState<number | null>(null);

    useEffect(() => {
        fetchTeachers();
    }, []);

    const fetchTeachers = async () => {
        try {
            const res = await api.get("/teachers");
            setTeachers(res.data);
        } catch (e) { console.error(e) }
    };

    const [file, setFile] = useState<File | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingId) {
                await api.put(`/admin/teachers/${editingId}`, {
                   full_name: form.full_name,
                   email: form.email,
                   phone_number: form.phone_number,
                   department: form.department,
                   designation: form.designation
                });
                // alert("Teacher Updated Successfully"); // Removed alert for smoother UX, maybe add toast later?
                setEditingId(null);
            } else {
                if (!form.phone_number) {
                    alert("Phone number is required."); // Keep basic validation alert for now
                    return;
                }
                
                const formData = new FormData();
                formData.append("full_name", form.full_name);
                formData.append("email", form.email);
                formData.append("phone_number", form.phone_number);
                formData.append("department", form.department);
                formData.append("designation", form.designation);
                if (file) {
                    formData.append("photo", file);
                }

                await api.post("/teachers", formData);
            }
            fetchTeachers();
            setForm({
                email: "",
                password: "",
                full_name: "",
                phone_number: "",
                department: "CS",
                designation: "Assistant Professor"
            });
            setFile(null);
        } catch (e: any) {
             console.error(e);
             alert("Error: " + (e.response?.data?.detail || e.message));
        }
    };

    const filteredTeachers = teachers.filter(t => 
        t.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        t.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.teacher_profile?.department?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500 container mx-auto p-4 md:p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                     <h1 className="text-3xl font-bold tracking-tight text-foreground">Manage Teachers</h1>
                     <p className="text-muted-foreground mt-1">Onboard and manage faculty members efficiently.</p>
                </div>
                <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search faculty..." 
                        className="pl-9 bg-background border-input shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>
            
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                 {/* Left Column: Form */}
                 <Card className="xl:col-span-4 shadow-lg border-l-4 border-l-primary h-fit sticky top-20">
                    <CardHeader className="pb-4 border-b bg-muted/40">
                        <CardTitle className="flex items-center gap-2 text-lg">
                            {editingId ? <Pencil className="h-5 w-5 text-primary" /> : <Plus className="h-5 w-5 text-primary" />}
                            {editingId ? "Edit Teacher Details" : "Add New Teacher"}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Personal Info</Label>
                                <Input 
                                    value={form.full_name} 
                                    onChange={e => setForm({...form, full_name: e.target.value})} 
                                    required 
                                    className="bg-background" 
                                    placeholder="Full Name" 
                                />
                                <Input 
                                    type="email" 
                                    value={form.email} 
                                    onChange={e => setForm({...form, email: e.target.value})} 
                                    required 
                                    className="bg-background" 
                                    placeholder="Email Address" 
                                />
                                <Input 
                                    value={form.phone_number} 
                                    onChange={e => setForm({...form, phone_number: e.target.value})} 
                                    required 
                                    placeholder="Phone Number (Password)" 
                                    className="font-mono bg-background" 
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Academic Details</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    <Input 
                                        value={form.department} 
                                        onChange={e => setForm({...form, department: e.target.value})} 
                                        className="bg-background" 
                                        placeholder="Dept (e.g. CS)"
                                    />
                                    <Input 
                                        value={form.designation} 
                                        onChange={e => setForm({...form, designation: e.target.value})} 
                                        className="bg-background" 
                                        placeholder="Role"
                                    />
                                </div>
                            </div>

                            {!editingId && (
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Profile Photo</Label>
                                    <Input 
                                        type="file" 
                                        onChange={e => setFile(e.target.files?.[0] || null)} 
                                        className="bg-background file:text-primary file:font-semibold" 
                                        accept="image/*" 
                                    />
                                </div>
                            )}

                            <div className="pt-4 flex gap-3">
                                <Button type="submit" className="flex-1 shadow-md font-semibold">
                                    {editingId ? "Update Details" : "Create Account"}
                                </Button>
                                {editingId && (
                                    <Button type="button" variant="outline" onClick={() => {
                                        setEditingId(null);
                                        setForm({...form, full_name: "", email: "", phone_number: "", department: "CS", designation: "Assistant Professor"});
                                    }}>Cancel</Button>
                                )}
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {/* Right Column: Directory */}
                <Card className="xl:col-span-8 shadow-md border overflow-hidden flex flex-col h-full bg-card/50">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 border-b">
                        <div className="space-y-1">
                            <CardTitle className="flex items-center gap-2 text-xl">
                                <Users className="h-5 w-5 text-primary" />
                                Faculty Directory
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">List of all registered faculty members</p>
                        </div>
                        <Badge variant="secondary" className="px-3 py-1 font-mono text-xs">
                            Total: {teachers.length}
                        </Badge>
                    </CardHeader>
                    <CardContent className="p-0 flex-1 bg-background">
                         <div className="max-h-[600px] overflow-auto p-4 space-y-3">
                            {filteredTeachers.length === 0 ? (
                                <div className="text-center py-16 flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed rounded-xl m-4 bg-muted/20">
                                    <div className="bg-muted p-4 rounded-full mb-3">
                                        <Users className="h-8 w-8 opacity-50" />
                                    </div>
                                    <h3 className="font-semibold text-lg">No teachers found</h3>
                                    <p className="text-sm opacity-70">Add a new faculty member to get started.</p>
                                </div>
                            ) : 
                            filteredTeachers.map((t: any) => (
                                <div key={t.id} className="p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between group bg-card hover:bg-muted/30 border hover:border-primary/40 transition-all duration-200">
                                    <div className="flex gap-4 items-center">
                                        <div className="h-14 w-14 rounded-full overflow-hidden border-2 border-primary/20 shadow-sm shrink-0">
                                            {t.profile_image ? (
                                                <img src={`http://localhost:8000/${t.profile_image}`} alt={t.full_name} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="h-full w-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                                                    {t.full_name?.charAt(0) || "T"}
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex items-center flex-wrap gap-2">
                                                <p className="font-semibold text-foreground text-base">{t.full_name}</p>
                                                <Badge variant="outline" className="text-[10px] uppercase px-1.5 h-5 border-primary/30 text-primary bg-primary/5">
                                                    {t.teacher_profile?.department || "N/A"}
                                                </Badge>
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs text-muted-foreground">
                                                <span className="flex items-center gap-1.5 truncate max-w-[180px]" title={t.email}>
                                                    <span className="w-1.5 h-1.5 rounded-full bg-primary/50" /> {t.email}
                                                </span>
                                                <span className="flex items-center gap-1.5 font-mono">
                                                    <span className="hidden sm:inline w-1.5 h-1.5 rounded-full bg-primary/50" /> {t.phone_number || "No Phone"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 sm:mt-0 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200 justify-end">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10" title="View Analytics" onClick={() => navigate(`/admin/teachers/${t.id}/analytics`)}>
                                            <BarChart2 className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10" onClick={() => {
                                            setEditingId(t.id);
                                            setForm({
                                                email: t.email,
                                                password: "", 
                                                full_name: t.full_name,
                                                phone_number: t.phone_number || "",
                                                department: t.teacher_profile?.department || "",
                                                designation: t.teacher_profile?.designation || ""
                                            });
                                        }}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={async () => {
                                            if(confirm(`Are you sure you want to remove ${t.full_name}?`)) {
                                                try {
                                                    await api.delete(`/teachers/${t.id}`);
                                                    fetchTeachers();
                                                } catch(e) { alert("Failed to delete") }
                                            }
                                        }}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
