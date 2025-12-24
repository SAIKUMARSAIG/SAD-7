import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import api from "@/lib/api";
import Webcam from "react-webcam";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, Upload, Camera, RefreshCw, Trash2, Edit } from "lucide-react";

export default function StudentsPage() {
    // Component for managing students and registering faces
    const [students, setStudents] = useState<any[]>([]);
    const [classes, setClasses] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'list' | 'add'>('list');
    
    // Form State
    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        roll_number: "",
        department: "",
        class_id: "",
        phone_number: "",
    });
    
    const [editingId, setEditingId] = useState<number | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    
    // Camera State
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const webcamRef = useRef<Webcam>(null);
    
    const location = useLocation();
    const [filterClassId, setFilterClassId] = useState<string | null>(null);

    useEffect(() => {
        fetchData();
        if (location.state?.classId) {
            setFilterClassId(location.state.classId.toString());
        }
    }, [location.state]);

    const fetchData = async () => {
        try {
            const [studentsRes, classesRes] = await Promise.all([
                api.get("/students/my-students"),
                api.get("/classes/my-classes")
            ]);
            setStudents(studentsRes.data);
            setClasses(classesRes.data);
        } catch (e) {
            console.error(e);
        }
    };

    const handleDelete = async (studentId: number) => {
        if (!confirm("Are you sure you want to delete this student? This action cannot be undone.")) return;
        try {
            await api.delete(`/students/${studentId}`);
            setStudents(students.filter(s => s.id !== studentId));
        } catch (error) {
            console.error(error);
            alert("Failed to delete student");
        }
    };

    const handleEdit = (student: any) => {
        setEditingId(student.id);
        // Find class ID based on name if needed or assume student object has it
        // The student object from 'my-students' has 'class' as name. We need ID.
        // Handle comma-separated classes (e.g. "Chemistry, DAA")
        // We just pick the first one that matches one of the teacher's classes to pre-fill the dropdown
        const studentClasses = student.class.split(',').map((s: string) => s.trim());
        const classObj = classes.find(c => studentClasses.includes(c.course_name));
        
        setFormData({
            full_name: student.name,
            email: student.email,
            roll_number: student.roll_number,
            department: "", // Not returned by get_my_students
            class_id: classObj ? classObj.id.toString() : "",
            phone_number: "" // Not returned
        });
        // We can't edit photo easily here without re-upload, let's keep it null
        setFile(null);
        setPreviewUrl(null);
        setActiveTab('add');
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setPreviewUrl(URL.createObjectURL(selectedFile));
            setIsCameraOpen(false);
        }
    };

    const handleCapture = (e: React.MouseEvent) => {
        e.preventDefault();
        if (webcamRef.current) {
            const imageSrc = webcamRef.current.getScreenshot();
            if (imageSrc) {
                // Convert Base64 to File
                const arr = imageSrc.split(',');
                const mime = arr[0].match(/:(.*?);/)![1];
                const bstr = atob(arr[1]);
                let n = bstr.length;
                const u8arr = new Uint8Array(n);
                while (n--) {
                    u8arr[n] = bstr.charCodeAt(n);
                }
                const capturedFile = new File([u8arr], "capture.jpg", { type: mime });
                
                setFile(capturedFile);
                setPreviewUrl(imageSrc);
                setIsCameraOpen(false);
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // For Edit: Photo is optional
        // For Create: Photo is required
        if (!editingId && (!file || !formData.class_id)) {
            alert("Please fill all fields and capture/upload a photo.");
            return;
        }

        setIsLoading(true);
        const data = new FormData();
        data.append("full_name", formData.full_name);
        data.append("email", formData.email);
        data.append("roll_number", formData.roll_number);
        data.append("department", formData.department);
        data.append("class_id", formData.class_id);
        data.append("phone_number", formData.phone_number);
        if (file) {
            data.append("photo", file);
        }

        try {
            if (editingId) {
                await api.put(`/students/${editingId}`, data, {
                    headers: { "Content-Type": "multipart/form-data" }
                });
                alert("Student updated successfully!");
            } else {
                await api.post("/students/enroll", data, {
                    headers: { "Content-Type": "multipart/form-data" }
                });
                alert("Student Registered & Face Enrolled successfully!");
            }
            setActiveTab('list');
            setEditingId(null);
            fetchData();
            // Reset form
            setFormData({ full_name: "", email: "", roll_number: "", department: "", class_id: "", phone_number: "" });
            setFile(null);
            setPreviewUrl(null);
        } catch (error: any) {
            console.error(error);
            alert(error.response?.data?.detail || "Operation failed");
        } finally {
            setIsLoading(false);
        }
    };

    const resetForm = () => {
        setEditingId(null);
        setFormData({ full_name: "", email: "", roll_number: "", department: "", class_id: "", phone_number: "" });
        setFile(null);
        setPreviewUrl(null);
        setActiveTab('add');
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <h1 className="text-3xl font-bold text-foreground">
                    Student Management
                </h1>
                <div className="flex bg-muted p-1 rounded-lg">
                    <button 
                        onClick={() => setActiveTab('list')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'list' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        Directory
                    </button>
                    <button 
                         onClick={resetForm}
                         className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'add' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        {editingId ? "Edit Student" : "Register Student"}
                    </button>
                </div>
            </div>

            {activeTab === 'list' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {students
                        .filter(s => {
                            if (!filterClassId) return true;
                            const targetClass = classes.find(c => c.id == filterClassId)?.course_name;
                            if (!targetClass) return false;
                            // Backend returns "Class A, Class B"
                            return s.class.includes(targetClass); 
                        }) 
                        .length === 0 ? (
                        <div className="col-span-full text-center py-10 bg-muted/30 rounded-lg border border-dashed border-border">
                            <Users size={48} className="mx-auto text-muted-foreground mb-2 opacity-50" />
                            <p className="text-muted-foreground">No students found {filterClassId ? "for this class" : ""}.</p>
                            <Button variant="link" onClick={resetForm}>Register a student</Button>
                            {filterClassId && <Button variant="link" onClick={() => setFilterClassId(null)} className="text-destructive">Clear Filter</Button>}
                        </div>
                    ) : (
                        students
                        .filter(s => {
                            if (!filterClassId) return true;
                            const targetClass = classes.find(c => c.id == filterClassId)?.course_name;
                            if (!targetClass) return false;
                            return s.class.includes(targetClass);
                        })
                        .map((student) => (
                            <Card key={student.id} className="overflow-hidden hover:shadow-md transition-shadow relative group bg-card border-border">
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div className="flex items-center space-x-4">
                                        <Avatar className="h-12 w-12 border-2 border-primary/20">
                                            <AvatarImage 
                                                src={student.profile_image ? `http://localhost:8000/${student.profile_image}` : `https://ui-avatars.com/api/?name=${student.name}&background=random`} 
                                                className="object-cover"
                                            />
                                            <AvatarFallback>{student.name[0]}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-semibold text-foreground">{student.name}</p>
                                            <p className="text-xs text-muted-foreground">{student.roll_number}</p>
                                            <p className="text-xs text-primary font-medium">{student.class}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={() => handleEdit(student)}
                                            className="text-muted-foreground hover:text-primary hover:bg-muted"
                                        >
                                            <Edit size={18} />
                                        </Button>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={() => handleDelete(student.id)}
                                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                        >
                                            <Trash2 size={18} />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            ) : (
                <div className="max-w-3xl mx-auto">
                    <Card className="border-t-4 border-t-primary shadow-lg bg-card">
                        <CardHeader>
                            <CardTitle>{editingId ? "Edit Student Details" : "Register Student Face"}</CardTitle>
                            <CardDescription>
                                {editingId ? "Update student information." : "Capture a clear photo of the student to enable automated attendance."}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-8">
                                {/* Photo Upload Section - Only show for new registration or if user wants to change (optional) */}
                                <div className="flex flex-col items-center gap-4">
                                     {!isCameraOpen ? (
                                        <div className="relative group">
                                             <div className={`w-40 h-40 rounded-full border-4 border-dashed flex items-center justify-center overflow-hidden bg-muted/50 shadow-inner ${previewUrl ? 'border-primary' : 'border-border'}`}>
                                                {previewUrl ? (
                                                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="text-center p-4">
                                                        <Users size={32} className="mx-auto text-muted-foreground mb-2 opacity-50" />
                                                        <span className="text-xs text-muted-foreground">{editingId ? "Keep Current" : "No Photo"}</span>
                                                    </div>
                                                )}
                                             </div>
                                             {/* Overlay Actions */}
                                             <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex gap-2 w-max">
                                                 <label className="cursor-pointer bg-background text-foreground border border-border shadow-sm hover:bg-muted px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 transition-transform hover:scale-105">
                                                    <Upload size={12} /> Upload
                                                    <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                                                 </label>
                                                 <button 
                                                    type="button" 
                                                    onClick={() => setIsCameraOpen(true)}
                                                    className="bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 transition-transform hover:scale-105"
                                                 >
                                                    <Camera size={12} /> Camera
                                                 </button>
                                             </div>
                                        </div>
                                     ) : (
                                         <div className="relative rounded-xl overflow-hidden border-2 border-primary shadow-2xl bg-black w-64 h-64">
                                             <Webcam 
                                                ref={webcamRef}
                                                screenshotFormat="image/jpeg"
                                                className="w-full h-full object-cover"
                                                videoConstraints={{ facingMode: "user" }}
                                             />
                                             <button 
                                                type="button" 
                                                onClick={handleCapture}
                                                className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-background text-primary rounded-full p-3 shadow-lg hover:scale-110 transition-transform"
                                             >
                                                <div className="w-4 h-4 rounded-full bg-primary" />
                                             </button>
                                             <button 
                                                type="button" 
                                                onClick={() => setIsCameraOpen(false)}
                                                className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70"
                                             >
                                                 <RefreshCw size={14} />
                                             </button>
                                         </div>
                                     )}
                                    <p className="text-center text-xs text-muted-foreground">
                                        {editingId ? "Upload new photo to replace current one (optional)." : "Face must be centered and clearly visible."}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label>Full Name</Label>
                                        <Input placeholder="John Doe" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} required className="bg-background" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Roll Number</Label>
                                        <Input placeholder="CS2023001" value={formData.roll_number} onChange={e => setFormData({...formData, roll_number: e.target.value})} required className="bg-background" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Department</Label>
                                        <Input placeholder="Computer Science" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} required className="bg-background" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Email</Label>
                                        <Input type="email" placeholder="student@college.edu" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required className="bg-background" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Phone Number (for SMS)</Label>
                                        <Input placeholder="9876543210" value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} className="bg-background" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Assign to Class</Label>
                                        <select 
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            value={formData.class_id}
                                            onChange={e => setFormData({...formData, class_id: e.target.value})}
                                            required
                                        >
                                            <option value="">Select Class...</option>
                                            {classes.map((cls) => (
                                                <option key={cls.id} value={cls.id}>{cls.course_name} ({cls.course_code})</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <Button type="submit" className="w-full h-12 text-lg shadow-md" disabled={isLoading}>
                                    {isLoading ? "Processing..." : (editingId ? "Update Student" : "Save Student & Face Data")}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
