import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, UserPlus, Trash2, Search, Shield } from "lucide-react";

export default function ManageAdmins() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [admins, setAdmins] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    
    useEffect(() => {
        if (user && user.email !== "saigudipati9000@gmail.com") {
            navigate("/admin/dashboard");
        }
    }, [user, navigate]);

    const [form, setForm] = useState({
        email: "",
        full_name: "",
        phone_number: "",
        designation: "System Administrator"
    });

    const [file, setFile] = useState<File | null>(null);

    useEffect(() => {
        fetchAdmins();
    }, []);

    const fetchAdmins = async () => {
        try {
            const res = await api.get("/admins");
            setAdmins(res.data);
        } catch (e) { console.error(e) }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!form.phone_number) {
                 alert("Phone number is required (used as password).");
                 return;
            }
            
            const formData = new FormData();
            formData.append("full_name", form.full_name);
            formData.append("email", form.email);
            formData.append("phone_number", form.phone_number);
            formData.append("designation", form.designation);
            if (file) {
                formData.append("photo", file);
            }

            await api.post("/admins", formData);
            fetchAdmins();
            setForm({
                email: "",
                full_name: "",
                phone_number: "",
                designation: "System Administrator"
            });
            setFile(null);
        } catch (e: any) {
            alert("Error: " + (e.response?.data?.detail || e.message));
        }
    };

    const handleDelete = async (id: number, name: string) => {
        if(confirm(`Are you sure you want to remove admin ${name}? This cannot be undone.`)) {
            try {
                await api.delete(`/admins/${id}`);
                fetchAdmins();
            } catch(e: any) { alert("Failed to delete: " + (e.response?.data?.detail || e.message)) }
        }
    }

    const filteredAdmins = admins.filter(a => 
        a.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500 container mx-auto p-4 md:p-6">
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                     <h1 className="text-3xl font-bold tracking-tight text-foreground">Manage Administrators</h1>
                     <p className="text-muted-foreground mt-1">Grant system access to other administrators.</p>
                </div>
                <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search admins..." 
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
                             <UserPlus className="h-5 w-5 text-primary" />
                             Add New Admin
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Personal Details</Label>
                                <Input 
                                    value={form.full_name} 
                                    onChange={e => setForm({...form, full_name: e.target.value})} 
                                    required 
                                    className="bg-background" 
                                    placeholder="Full Name (e.g. John Doe)" 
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
                                    placeholder="Phone Number (acts as password)" 
                                    className="font-mono bg-background" 
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Role Information</Label>
                                <Input 
                                    value={form.designation} 
                                    onChange={e => setForm({...form, designation: e.target.value})} 
                                    className="bg-background" 
                                    placeholder="Designation / Role"
                                />
                                <div className="pt-2">
                                    <Label className="block mb-2 text-xs">Profile Photo</Label>
                                    <Input 
                                        type="file" 
                                        onChange={e => setFile(e.target.files?.[0] || null)} 
                                        className="bg-background file:text-primary file:font-semibold cursor-pointer" 
                                        accept="image/*" 
                                    />
                                </div>
                            </div>
                            
                            <Button type="submit" className="w-full shadow-md font-semibold text-primary-foreground hover:opacity-90 transition-opacity mt-2">
                                Create Admin Account
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Right Column: Directory */}
                <Card className="xl:col-span-8 shadow-md border overflow-hidden flex flex-col h-full bg-card/50">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 border-b">
                        <div className="space-y-1">
                            <CardTitle className="flex items-center gap-2 text-xl">
                                <Shield className="h-5 w-5 text-primary" />
                                Admin Directory
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">List of all registered system administrators</p>
                        </div>
                        <Badge variant="secondary" className="px-3 py-1 font-mono text-xs">
                            Total: {admins.length}
                        </Badge>
                    </CardHeader>
                    <CardContent className="p-0 flex-1 bg-background">
                         <div className="max-h-[600px] overflow-auto p-4 space-y-3">
                            {filteredAdmins.length === 0 ? (
                                <div className="text-center py-16 flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed rounded-xl m-4 bg-muted/20">
                                    <div className="bg-muted p-4 rounded-full mb-3">
                                        <ShieldCheck className="h-8 w-8 opacity-50" />
                                    </div>
                                    <h3 className="font-semibold text-lg">No admins found</h3>
                                    <p className="text-sm opacity-70">Adjust your search or add a new admin.</p>
                                </div>
                            ) :
                            filteredAdmins.map((admin: any) => (
                                <div key={admin.id} className="p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between group bg-card hover:bg-muted/30 border hover:border-primary/40 transition-all duration-200">
                                    <div className="flex gap-4 items-center">
                                        <div className="h-14 w-14 rounded-full overflow-hidden border-2 border-primary/20 shadow-sm shrink-0">
                                            {admin.profile_image ? (
                                                <img src={`http://localhost:8000/${admin.profile_image}`} alt={admin.full_name} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="h-full w-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                                                    {admin.full_name?.charAt(0) || "A"}
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <p className="font-semibold text-foreground text-base">{admin.full_name}</p>
                                                {admin.role_id === 1 && <Badge className="text-[10px] uppercase px-1.5 h-5">System Admin</Badge>}
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs text-muted-foreground">
                                                <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-primary/50" /> {admin.email}</span>
                                                <span className="flex items-center gap-1.5"><span className="hidden sm:inline w-1.5 h-1.5 rounded-full bg-primary/50" /> {admin.phone_number || "No Phone"}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 sm:mt-0 flex items-center justify-end">
                                         <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(admin.id, admin.full_name)}>
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Remove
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
