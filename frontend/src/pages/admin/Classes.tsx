import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, BookOpen, Calendar, BookPlus, Search, Edit, User, Clock, CheckCircle2, MoreVertical, Plus } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ManageClasses() {
    const [classes, setClasses] = useState<any[]>([]);
    const [teachers, setTeachers] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    
    // Split schedule info into parts for better UX
    const [scheduleDay, setScheduleDay] = useState("Mon");
    const [startTime, setStartTime] = useState("10:00");
    const [endTime, setEndTime] = useState("11:00");

    const [editingId, setEditingId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const [form, setForm] = useState({
        course_name: "",
        course_code: "",
        teacher_id: "",
    });

    useEffect(() => {
        fetchClasses();
        fetchTeachers();
    }, []);

    const fetchClasses = async () => {
        try {
            const res = await api.get("/classes");
            setClasses(res.data);
        } catch (e) { console.error(e) }
    };

    const fetchTeachers = async () => {
        try {
            const res = await api.get("/teachers");
            setTeachers(res.data);
        } catch (e) { console.error(e) }
    };

    const getTeacherName = (id: number) => {
        const teacher = teachers.find(t => t.teacher_profile?.id === id);
        return teacher ? teacher.full_name : `ID: ${id}`;
    };

    const formatTime = (time: string) => {
        if (!time) return "";
        const [hours, minutes] = time.split(':');
        const h = parseInt(hours);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12}:${minutes} ${ampm}`;
    }

    const parseSchedule = (scheduleInfo: string) => {
        try {
            const parts = scheduleInfo.split(' ');
            if (parts.length >= 1) setScheduleDay(parts[0]);
        } catch (e) {
            console.log("Schedule parsing failed", e);
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const formattedSchedule = `${scheduleDay} ${formatTime(startTime)} - ${formatTime(endTime)}`;
            
            const payload = {
                course_name: form.course_name,
                course_code: form.course_code.toUpperCase(),
                teacher_id: parseInt(form.teacher_id),
                schedule_info: formattedSchedule
            };

            if (editingId) {
                await api.put(`/classes/${editingId}`, payload);
            } else {
                await api.post("/classes", payload);
            }
            
            fetchClasses();
            resetForm();
        } catch (e: any) {
             alert("Error processing class: " + (e.response?.data?.detail || e.message));
        } finally {
            setIsLoading(false);
        }
    };

    const resetForm = () => {
        setForm({...form, course_name: "", course_code: "", teacher_id: ""});
        setScheduleDay("Mon");
        setStartTime("10:00");
        setEndTime("11:00");
        setEditingId(null);
    }

    const handleEdit = (c: any) => {
        setEditingId(c.id);
        setForm({
            course_name: c.course_name,
            course_code: c.course_code,
            teacher_id: c.teacher_id.toString()
        });
        parseSchedule(c.schedule_info);
    };

    const handleDelete = async (id: number, name: string) => {
        if(confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) {
            try {
                await api.delete(`/classes/${id}`); 
                fetchClasses();
            } catch(e) { alert("Failed to delete class"); }
        }
    }

    const filteredClasses = classes.filter(c => 
        c.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.course_code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500 container mx-auto p-4 md:p-6">
             {/* Header Section */}
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                     <h1 className="text-3xl font-bold tracking-tight text-foreground">Manage Classes</h1>
                     <p className="text-muted-foreground mt-1">Create and schedule academic courses.</p>
                </div>
                <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search courses..." 
                        className="pl-9 bg-background border-input shadow-sm" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
                 {/* Left Column: Form (1/3 width on large screens) */}
                 <div className="xl:col-span-1">
                    <Card className="shadow-lg border-l-4 border-l-primary h-fit sticky top-20">
                        <CardHeader className="pb-4 border-b bg-muted/40">
                            <CardTitle className="flex items-center gap-2 text-lg">
                                {editingId ? (
                                    <>
                                        <Edit className="h-5 w-5 text-primary" />
                                        Edit Class
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-5 w-5 text-primary" />
                                        Create Class
                                    </>
                                )}
                            </CardTitle>
                            <CardDescription>
                                {editingId ? "Modify course details." : "Add a new course to the catalog."}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Course Details</Label>
                                    <Input 
                                        value={form.course_name} 
                                        onChange={e => setForm({...form, course_name: e.target.value})} 
                                        placeholder="Course Name" 
                                        required 
                                        className="bg-background" 
                                    />
                                    <Input 
                                        value={form.course_code} 
                                        onChange={e => setForm({...form, course_code: e.target.value.toUpperCase()})} 
                                        placeholder="Course Code (e.g. CS101)" 
                                        required 
                                        className="font-mono bg-background uppercase" 
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Instructor</Label>
                                    <select 
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        value={form.teacher_id} 
                                        onChange={e => setForm({...form, teacher_id: e.target.value})}
                                        required
                                    >
                                        <option value="">Select Faculty Member</option>
                                        {teachers.map((t: any) => (
                                            <option key={t.id} value={t.teacher_profile?.id}>
                                                {t.full_name} {t.teacher_profile?.department ? `(${t.teacher_profile.department})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div className="space-y-3">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Schedule</Label>
                                    <div className="space-y-2">
                                        <select 
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            value={scheduleDay}
                                            onChange={(e) => setScheduleDay(e.target.value)}
                                        >
                                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                                                <option key={day} value={day}>{day}</option>
                                            ))}
                                        </select>
                                        <div className="flex items-center gap-2">
                                            <Input 
                                                type="time" 
                                                value={startTime} 
                                                onChange={(e) => setStartTime(e.target.value)}
                                                className="bg-background flex-1"
                                            />
                                            <span className="text-muted-foreground shrink-0">-</span>
                                            <Input 
                                                type="time" 
                                                value={endTime} 
                                                onChange={(e) => setEndTime(e.target.value)}
                                                className="bg-background flex-1"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 p-2 bg-muted/50 rounded text-xs text-muted-foreground">
                                        <Clock className="h-3 w-3" />
                                        <span>Preview: {scheduleDay}, {formatTime(startTime)} - {formatTime(endTime)}</span>
                                    </div>
                                </div>

                                <div className="pt-4 flex gap-3">
                                     {editingId && (
                                        <Button type="button" variant="outline" onClick={resetForm} className="flex-1">
                                            Cancel
                                        </Button>
                                     )}
                                    <Button type="submit" disabled={isLoading} className="flex-1 shadow-md">
                                        {isLoading ? "Saving..." : editingId ? "Save Changes" : "Create Course"}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                 </div>

                {/* Right Column: Course List (2/3 width on large screens) */}
                <div className="xl:col-span-2 space-y-4">
                     <div className="flex items-center justify-between pb-2">
                        <h2 className="text-xl font-bold tracking-tight">Course Catalog</h2>
                        <Badge variant="secondary">{classes.length} Total</Badge>
                     </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredClasses.length === 0 ? (
                            <div className="col-span-full py-12 flex flex-col items-center justify-center text-center border-2 border-dashed rounded-lg bg-muted/10">
                                <div className="bg-muted p-4 rounded-full mb-3">
                                    <BookOpen className="h-8 w-8 text-muted-foreground/50" />
                                </div>
                                <h3 className="text-lg font-medium">No courses found</h3>
                                <p className="text-sm text-muted-foreground max-w-sm mt-1">
                                    Get started by creating a new course using the form on the left.
                                </p>
                            </div>
                        ) : filteredClasses.map((c: any) => (
                            <Card key={c.id} className="group hover:border-primary/50 transition-colors duration-300 relative overflow-hidden">
                                {/* Accent Stripe */}
                                <div className="absolute top-0 left-0 w-1 h-full bg-primary/80" />
                                
                                <CardContent className="p-4 pl-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10 border bg-background">
                                                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                                                    {c.course_code.substring(0, 2)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="space-y-0.5">
                                                <h3 className="font-semibold text-base leading-none">{c.course_name}</h3>
                                                <p className="text-xs font-mono text-muted-foreground">{c.course_code}</p>
                                            </div>
                                        </div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                                                    <MoreVertical className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleEdit(c)}>
                                                    <Edit className="mr-2 h-4 w-4" /> Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(c.id, c.course_name)}>
                                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                    
                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <User className="h-4 w-4 shrink-0 opacity-70" />
                                            <span className="truncate max-w-[180px]">{getTeacherName(c.teacher_id)}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <Calendar className="h-4 w-4 shrink-0 opacity-70" />
                                            <span className="truncate">{c.schedule_info || "Not scheduled"}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-4 pt-4 border-t flex items-center justify-between">
                                        <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                                            <CheckCircle2 className="w-3 h-3 mr-1" /> Active
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground font-mono">ID: {c.id}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
