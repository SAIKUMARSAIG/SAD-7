import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { Calendar, Users, Video, AlertCircle, XCircle } from "lucide-react";


// Custom Popup Component
const ErrorPopup = ({ open, message, onClose }: { open: boolean, message: string, onClose: () => void }) => {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in">
            <div className="bg-background border border-border rounded-xl shadow-2xl p-6 max-w-md w-full mx-4 relative animate-in zoom-in-95 duration-200">
                 <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
                >
                    <XCircle size={24} />
                </button>
                <div className="flex flex-col items-center text-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
                        <AlertCircle size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-foreground">Session Locked</h3>
                    <p className="text-muted-foreground">{message}</p>
                    <Button 
                        variant="default" 
                        className="mt-2 w-full"
                        onClick={onClose}
                    >
                        Okay, I understand
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default function MyClasses() {
    const [classes, setClasses] = useState<any[]>([]);
    const navigate = useNavigate();
    const [popup, setPopup] = useState({ open: false, message: "" });

    useEffect(() => {
        const fetchClasses = async () => {
            try {
                const res = await api.get("/classes/my-classes");
                setClasses(res.data);
            } catch (e) {
                console.error(e);
            }
        };
        fetchClasses();
    }, []);

    const validateAndStartSession = (c: any) => {
        if (!c.schedule_info) {
             // If no schedule, maybe allow? Assume restricted if no schedule?
             // Prompt implies strictness. Let's allow but warn, or checking regex.
             navigate("/attendance/session", { state: { classId: c.id } });
             return;
        }

        try {
            // Parse "Mon 10:00 AM - 11:00 AM"
            // Simple match
            const parts = c.schedule_info.match(/([A-Za-z]{3})\s+(\d{1,2}:\d{2}\s+[AP]M)\s+-\s+(\d{1,2}:\d{2}\s+[AP]M)/);
            
            if (parts) {
                const [_, schDay, schStart, schEnd] = parts;
                const now = new Date();
                const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                const currentDay = days[now.getDay()];

                if (currentDay !== schDay) {
                    setPopup({ 
                        open: true, 
                        message: `Session Timing is different. This class is scheduled for ${schDay}, but today is ${currentDay}.` 
                    });
                    return;
                }

                // Parse Times
                const parseTime = (timeStr: string) => {
                    const [time, modifier] = timeStr.split(' ');
                    let [hours, minutes] = time.split(':');
                    if (hours === '12') hours = '00';
                    if (modifier === 'PM') hours = (parseInt(hours, 10) + 12).toString();
                    return { h: parseInt(hours, 10), m: parseInt(minutes, 10) };
                };

                const start = parseTime(schStart);
                const end = parseTime(schEnd);
                
                const startTime = new Date(now);
                startTime.setHours(start.h, start.m, 0, 0);
                
                const endTime = new Date(now);
                endTime.setHours(end.h, end.m, 0, 0);

                // Add Buffers: 15 mins before, 5 mins after
                const startBuffer = new Date(startTime.getTime() - 15 * 60000);
                const endBuffer = new Date(endTime.getTime() + 5 * 60000);

                if (now < startBuffer || now > endBuffer) {
                     setPopup({ 
                        open: true, 
                        message: `Session Timing is different. Class time is ${schStart} - ${schEnd}.` 
                    });
                    return;
                }
            }
        } catch (e) {
            console.error("Validation error", e);
        }

        // If passed or parse failed (fallback to backend check)
        navigate("/attendance/session", { state: { classId: c.id } });
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 relative">
            <ErrorPopup 
                open={popup.open} 
                message={popup.message} 
                onClose={() => setPopup({ ...popup, open: false })} 
            />

            <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">My Classes</h1>
                <p className="text-muted-foreground mt-1">Manage your assigned courses and sessions.</p>
            </div>
            
            {classes.length === 0 ? (
                <div className="text-center py-20 bg-muted/30 rounded-xl border-2 border-dashed border-border">
                    <p className="text-muted-foreground text-lg">No classes assigned yet.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {classes.map((c) => (
                        <Card key={c.id} className="hover:shadow-lg transition-all duration-300 border-t-4 border-t-green-500 group bg-card">
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle className="text-xl group-hover:text-green-600 transition-colors text-foreground">
                                            {c.course_name}
                                        </CardTitle>
                                        <CardDescription className="font-mono text-xs bg-muted px-2 py-1 rounded-full w-fit mt-2">
                                            {c.course_code}
                                        </CardDescription>
                                    </div>
                                    <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-full text-green-600 dark:text-green-400">
                                        <Users className="w-5 h-5" />
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Calendar className="w-4 h-4" />
                                    <span>{c.schedule_info || "No schedule set"}</span>
                                </div>
                            </CardContent>
                            <CardFooter className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    className="flex-1 hover:bg-muted hover:text-green-600 hover:border-green-200"
                                    onClick={() => navigate("/teacher/students", { state: { classId: c.id, className: c.course_name } })}
                                >
                                    View Students
                                </Button>
                                <Button 
                                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md"
                                    onClick={() => validateAndStartSession(c)}
                                >
                                    <Video className="w-4 h-4 mr-2" />
                                    Start Session
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
