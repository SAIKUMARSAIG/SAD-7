import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, UserPlus, Users, Search } from "lucide-react";

export default function StudentsPage() {
    const [students, setStudents] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [form, setForm] = useState({
        email: "",
        password: "password123", // Default for demo
        full_name: "",
        phone_number: "",
        roll_number: "",
        department: "CS",
        batch_year: 2025
    });
    
    useEffect(() => {
        fetchStudents();
    }, []);
    
    const fetchStudents = async () => {
        try {
            const res = await api.get("/students");
            setStudents(res.data);
        } catch (e) { console.error(e) }
    };
    
    const [file, setFile] = useState<File | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append("full_name", form.full_name);
            formData.append("email", form.email);
            formData.append("roll_number", form.roll_number);
            formData.append("department", form.department);
            formData.append("batch_year", form.batch_year.toString());
            // Add optional phone number
            if(form.phone_number) formData.append("phone_number", form.phone_number);
            
            if (file) {
                formData.append("photo", file);
            }

            await api.post("/students", formData);
            fetchStudents();
            setForm({...form, email: '', full_name: '', roll_number: '', phone_number: ''});
            setFile(null);
        } catch (e: any) {
            console.error(e);
            alert("Error creating student: " + (e.response?.data?.detail || e.message));
        }
    };
    
    const handleDelete = async (id: number, name: string) => {
        if(confirm(`Are you sure you want to remove student ${name}?`)) {
            try {
                await api.delete(`/students/${id}`);
                fetchStudents();
            } catch(e: any) { alert("Failed to delete") }
        }
    }

    const filteredStudents = students.filter(s => 
        s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.roll_number?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-8 animate-in fade-in duration-500 p-1">
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                     <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">Manage Students</h1>
                     <p className="text-muted-foreground mt-1">Enroll and manage student records efficiently.</p>
                </div>
                <div className="relative w-full md:w-64">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search students..." 
                        className="pl-8 bg-background border-border"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)} 
                    />
                </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                 <Card className="lg:col-span-5 shadow-md border-t-4 border-t-orange-600 h-fit">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                             <UserPlus className="h-5 w-5 text-orange-600" />
                             Add New Student
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label>Full Name</Label>
                                <Input 
                                    value={form.full_name} 
                                    onChange={e => setForm({...form, full_name: e.target.value})} 
                                    required 
                                    className="bg-background focus:bg-background transition-colors" 
                                    placeholder="Student Name" 
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Email Address</Label>
                                <Input 
                                    type="email" 
                                    value={form.email} 
                                    onChange={e => setForm({...form, email: e.target.value})} 
                                    required 
                                    className="bg-background focus:bg-background transition-colors" 
                                    placeholder="student@college.edu" 
                                />
                            </div>
                             <div className="space-y-2">
                                <Label>Phone Number</Label>
                                <Input 
                                    value={form.phone_number} 
                                    onChange={e => setForm({...form, phone_number: e.target.value})} 
                                    className="bg-background focus:bg-background transition-colors font-mono" 
                                    placeholder="+91 9876543210" 
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Roll Number</Label>
                                <Input 
                                    value={form.roll_number} 
                                    onChange={e => setForm({...form, roll_number: e.target.value})} 
                                    required 
                                    className="bg-background focus:bg-background transition-colors font-mono" 
                                    placeholder="2025CS101" 
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Department</Label>
                                    <Input 
                                        value={form.department} 
                                        onChange={e => setForm({...form, department: e.target.value})} 
                                        className="bg-background" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Batch Year</Label>
                                    <Input 
                                        type="number" 
                                        value={form.batch_year} 
                                        onChange={e => setForm({...form, batch_year: parseInt(e.target.value)})} 
                                        className="bg-background" 
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Profile Photo</Label>
                                <Input 
                                    type="file" 
                                    onChange={e => setFile(e.target.files?.[0] || null)} 
                                    className="bg-background file:text-orange-600" 
                                    accept="image/*" 
                                />
                            </div>
                            <Button type="submit" className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white shadow-md transition-all">
                                Create Student Record
                            </Button>
                        </form>
                    </CardContent>
                </Card>
                
                <Card className="lg:col-span-7 shadow-md border-t-4 border-t-red-600 overflow-hidden flex flex-col">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 bg-muted/20">
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-red-600" />
                            Student Directory
                        </CardTitle>
                        <Badge variant="secondary" className="px-3 py-1">
                            Total: {students.length}
                        </Badge>
                    </CardHeader>
                    <CardContent className="p-0 flex-1">
                        <div className="max-h-[600px] overflow-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-muted">
                            {filteredStudents.length === 0 ? (
                                <div className="text-center py-16 flex flex-col items-center justify-center text-muted-foreground">
                                    <div className="bg-muted p-4 rounded-full mb-3">
                                        <Users className="h-8 w-8 opacity-50" />
                                    </div>
                                    <p>No students found.</p>
                                    <p className="text-sm opacity-70">Add one or adjust search.</p>
                                </div>
                            ) : 
                             filteredStudents.map((s: any) => (
                                <div key={s.id} className="p-4 rounded-xl flex justify-between items-center group bg-card hover:bg-accent/50 border border-border transition-all duration-200 shadow-sm hover:shadow-md">
                                    <div className="flex gap-4 items-center">
                                         <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-border shadow-sm shrink-0">
                                            {s.user?.profile_image ? (
                                                <img src={`http://localhost:8000/${s.user.profile_image}`} alt={s.full_name} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="h-full w-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white font-bold text-lg">
                                                    {s.full_name?.charAt(0) || "S"}
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className="font-semibold text-foreground text-lg">{s.full_name}</p>
                                                <Badge variant="outline" className="font-mono text-xs px-2 py-0 border-muted-foreground/30 text-muted-foreground">
                                                    {s.roll_number}
                                                </Badge>
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-xs text-muted-foreground mt-1">
                                                 <span className="flex items-center gap-1 truncate max-w-[200px]" title={s.email}>📧 {s.email}</span>
                                                 {s.phone_number && (
                                                    <>
                                                        <span className="hidden sm:inline w-1 h-1 rounded-full bg-muted-foreground/50"></span>
                                                        <span className="flex items-center gap-1 font-mono">📞 {s.phone_number}</span>
                                                    </>
                                                 )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-200">
                                         <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(s.id, s.full_name)}>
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
    );
}
