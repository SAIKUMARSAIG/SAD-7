
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Check, X, Clock, ArrowLeft, Loader2, Mail, AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ManualAttendance() {
    const [searchParams] = useSearchParams();
    const sessionId = searchParams.get("sessionId");
    const sessionName = searchParams.get("name") || "Session Details";
    const navigate = useNavigate();

    const [students, setStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<number | null>(null);

    // Custom Popups State
    const [popup, setPopup] = useState<{open: boolean, message: string, type: 'error'|'success'}>({ open: false, message: "", type: 'success' });
    const [confirmOpen, setConfirmOpen] = useState(false);

    useEffect(() => {
        if (!sessionId) {
             navigate("/teacher/attendance/history");
             return;
        }
        fetchStudents();
    }, [sessionId]);

    const fetchStudents = async () => {
        try {
            const res = await api.get(`/attendance/session/${sessionId}/students`);
            setStudents(res.data);
        } catch (e) {
            console.error(e);
            setPopup({ open: true, message: "Failed to load student list.", type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (studentId: number, status: string) => {
        setUpdating(studentId);
        try {
            await api.put(`/attendance/session/${sessionId}/record`, {
                student_id: studentId,
                status: status
            });
            // Optimistically update
            setStudents(students.map(s => s.student_id === studentId ? { ...s, status: status } : s));
        } catch (e) {
             setPopup({ open: true, message: "Failed to update status", type: 'error' });
        } finally {
            setUpdating(null);
        }
    };

    const handleNotify = async () => {
        setConfirmOpen(false);
        try {
            const res = await api.post(`/attendance/session/${sessionId}/notify-absent`);
            setPopup({ open: true, message: res.data.message || "Notifications sent successfully!", type: 'success' });
        } catch (e) {
            setPopup({ open: true, message: "Failed to send notifications.", type: 'error' });
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;

    const presentCount = students.filter(s => s.status === 'PRESENT').length;
    const absentCount = students.filter(s => s.status === 'ABSENT').length;
    const lateCount = students.filter(s => s.status === 'LATE').length;

    return (
        <div className="space-y-6 animate-in fade-in p-1 relative">
            
            {/* Success/Error Popup */}
            {popup.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-background border border-border rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 relative animate-in zoom-in-95 duration-200">
                        <button 
                            onClick={() => setPopup({ ...popup, open: false })}
                            className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <XCircle size={20} />
                        </button>
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className={`h-12 w-12 rounded-full flex items-center justify-center ${popup.type === 'error' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'}`}>
                                {popup.type === 'error' ? <AlertCircle size={28} /> : <CheckCircle2 size={28} />}
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-foreground">{popup.type === 'error' ? 'Error' : 'Success'}</h3>
                                <p className="text-sm text-muted-foreground mt-1">{popup.message}</p>
                            </div>
                            <Button 
                                variant={popup.type === 'error' ? "destructive" : "default"} 
                                className="mt-2 w-full"
                                onClick={() => setPopup({ ...popup, open: false })}
                            >
                                Okay
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmation Dialog */}
            {confirmOpen && (
                 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-background border border-border rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 relative animate-in zoom-in-95 duration-200">
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 flex items-center justify-center">
                                <Mail size={28} />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-foreground">Notify Absentees?</h3>
                                <p className="text-sm text-muted-foreground mt-1">This will send an email/SMS notification to all {absentCount} students marked as absent.</p>
                            </div>
                            <div className="flex gap-3 w-full mt-2">
                                <Button variant="outline" className="flex-1" onClick={() => setConfirmOpen(false)}>Cancel</Button>
                                <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleNotify}>Send</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{sessionName}</h1>
                    <div className="flex gap-4 text-sm text-muted-foreground mt-1">
                        <span className="text-green-500 font-medium">Present: {presentCount}</span>
                        <span className="text-red-500 font-medium">Absent: {absentCount}</span>
                        <span className="text-orange-500 font-medium">Late: {lateCount}</span>
                    </div>
                </div>
            </div>
            <div className="flex justify-end">
                <Button 
                    variant="outline" 
                    onClick={() => setConfirmOpen(true)}
                    disabled={absentCount === 0}
                >
                    <Mail className="mr-2 h-4 w-4" />
                    Notify Absentees
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {students.map((student) => (
                    <Card key={student.student_id} className={`transition-all hover:shadow-md ${student.status === 'PRESENT' ? 'border-l-4 border-l-green-500' : student.status === 'ABSENT' ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-orange-500'}`}>
                        <CardContent className="p-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-10 w-10 border border-border">
                                    <AvatarImage src={student.profile_image ? `http://localhost:8000/${student.profile_image}` : `https://ui-avatars.com/api/?name=${student.full_name}&background=random`} className="object-cover" />
                                    <AvatarFallback>{student.full_name?.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="overflow-hidden">
                                     <p className="font-semibold truncate">{student.full_name}</p>
                                     <p className="text-xs text-muted-foreground font-mono">{student.roll_number}</p>
                                </div>
                            </div>
                            
                            <div className="flex gap-1 shrink-0">
                                <Button 
                                    variant={student.status === 'PRESENT' ? "default" : "outline"} 
                                    size="icon" 
                                    className={`h-8 w-8 rounded-full ${student.status === 'PRESENT' ? 'bg-green-600 hover:bg-green-700' : 'hover:text-green-600 hover:bg-green-50'}`}
                                    onClick={() => updateStatus(student.student_id, 'PRESENT')}
                                    disabled={updating === student.student_id}
                                >
                                    <Check className="h-4 w-4" />
                                </Button>
                                <Button 
                                    variant={student.status === 'LATE' ? "default" : "outline"} 
                                    size="icon" 
                                    className={`h-8 w-8 rounded-full ${student.status === 'LATE' ? 'bg-orange-500 hover:bg-orange-600' : 'hover:text-orange-500 hover:bg-orange-50'}`}
                                    onClick={() => updateStatus(student.student_id, 'LATE')}
                                    disabled={updating === student.student_id}
                                >
                                    <Clock className="h-4 w-4" />
                                </Button>
                                <Button 
                                    variant={student.status === 'ABSENT' ? "default" : "outline"} 
                                    size="icon" 
                                    className={`h-8 w-8 rounded-full ${student.status === 'ABSENT' ? 'bg-red-600 hover:bg-red-700' : 'hover:text-red-600 hover:bg-red-50'}`}
                                    onClick={() => updateStatus(student.student_id, 'ABSENT')}
                                    disabled={updating === student.student_id}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}
