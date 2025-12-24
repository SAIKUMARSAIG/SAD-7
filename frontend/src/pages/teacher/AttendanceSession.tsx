import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import Webcam from "react-webcam";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { XCircle, AlertCircle, Camera, CheckCircle2, Clock, Bell, UserX, Square, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AttendanceSession() {
    const webcamRef = useRef<Webcam>(null);
    const [sessionId, setSessionId] = useState<number | null>(null);
    const [classId, setClassId] = useState<string>("");
    const [classes, setClasses] = useState<any[]>([]);
    const [logs, setLogs] = useState<{name: string, status: string, time: string, image?: string, message?: string}[]>([]);
    const [isCapturing, setIsCapturing] = useState(false);
    
    // Popup State
    const [errorPopup, setErrorPopup] = useState<{open: boolean, message: string, type: 'error'|'success'}>({ open: false, message: "", type: 'error' });
    const location = useLocation();

    useEffect(() => {
        if (location.state?.classId) {
             setClassId(location.state.classId.toString());
        }
    }, [location.state]);

    useEffect(() => {
        const fetchClasses = async () => {
            try {
                const res = await api.get("/classes/my-classes");
                setClasses(res.data);
            } catch (e) {
                console.error("Failed to fetch classes", e);
            }
        };
        fetchClasses();
    }, []);

    const startSession = async () => {
        if (!classId) return setErrorPopup({ open: true, message: "Please select a class first", type: 'error' });
        try {
            const res = await api.post("/attendance/session/start", { class_id: parseInt(classId) });
            setSessionId(res.data.id);
            setIsCapturing(true);
            setLogs([]); // Clear logs for new session
        } catch (e: any) {
            const msg = e.response?.data?.detail || e.message;
            setErrorPopup({ open: true, message: msg, type: 'error' });
        }
    };

    const stopSession = async () => {
        if (!sessionId) return;
        try {
            await api.post(`/attendance/session/${sessionId}/close`);
            setIsCapturing(false);
            setSessionId(null);
            setErrorPopup({ open: true, message: "Session Closed Successfully", type: 'success' });
        } catch (e) {
            setErrorPopup({ open: true, message: "Error closing session", type: 'error' });
        }
    };

    const notifyLateStudents = async () => {
        if (!sessionId) return;
        try {
            const res = await api.post(`/attendance/session/${sessionId}/notify-late`);
            setErrorPopup({ open: true, message: res.data.message || "Notifications sent!", type: 'success' });
        } catch (e: any) {
             const msg = e.response?.data?.detail || "Failed to send notifications";
             setErrorPopup({ open: true, message: msg, type: 'error' });
        }
    };

    const capture = async () => {
        if (!webcamRef.current || !sessionId) return;
        const imageSrc = webcamRef.current.getScreenshot();
        if (!imageSrc) return;

        try {
            const res = await api.post("/attendance/recognize", {
                session_id: sessionId,
                image_base64: imageSrc
            });
            
            // Handle Already Marked specifically
            if (res.data.status === "ALREADY_MARKED") {
                 setErrorPopup({ open: true, message: `Already took attendance for ${res.data.student_name}`, type: 'success' });
                 
                 // Also add to logs if not present (for cases where page was refreshed)
                 setLogs(prev => {
                    const existing = prev.find(l => l.name === res.data.student_name);
                    if (existing) return prev;
                    
                    return [{
                        name: res.data.student_name,
                        status: res.data.original_status || 'PRESENT',
                        time: new Date().toLocaleTimeString(),
                        message: "Previously Marked",
                        image: res.data.student_image
                    }, ...prev];
                 });
                 return; 
            }

            // Handle Class Over specifically
            if (res.data.status === "CLASS_OVER") {
                 setErrorPopup({ open: true, message: `Class time is over. Kindly consult with your faculty.`, type: 'error' });
                 return; 
            }

            if (res.data.status === "PRESENT" || res.data.status === "LATE" || res.data.status === "TOO_LATE" || res.data.status === "ABSENT") {
                setLogs(prev => {
                    const existing = prev.find(l => l.name === res.data.student_name);
                    if (existing && existing.status === res.data.status) return prev;
                    
                    return [{
                        name: res.data.student_name,
                        status: res.data.status,
                        time: new Date().toLocaleTimeString(),
                        message: res.data.message || (res.data.status === 'LATE' ? 'Late - SMS notification sent' : undefined),
                        image: res.data.student_image
                    }, ...prev]
                });
            }
        } catch (e) {
            console.error("Recognition failed", e);
        }
    };

    // Auto capture loop
    useEffect(() => {
        let interval: any;
        if (isCapturing) {
            interval = setInterval(capture, 3000); // Every 3 seconds
        }
        return () => clearInterval(interval);
    }, [isCapturing, sessionId]);

    return (
        <div className="p-6 h-full flex flex-col gap-6 max-h-[calc(100vh-4rem)]">
            
            {/* Custom Popup Overlay */}
            {errorPopup.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-background border border-border rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 relative animate-in zoom-in-95 duration-200">
                        <button 
                            onClick={() => setErrorPopup({ ...errorPopup, open: false })}
                            className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <XCircle size={20} />
                        </button>
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className={`h-12 w-12 rounded-full flex items-center justify-center ${errorPopup.type === 'error' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'}`}>
                                {errorPopup.type === 'error' ? <AlertCircle size={28} /> : <CheckCircle2 size={28} />}
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-foreground">{errorPopup.type === 'error' ? 'Notice' : 'Success'}</h3>
                                <p className="text-sm text-muted-foreground mt-1">{errorPopup.message}</p>
                            </div>
                            <Button 
                                variant={errorPopup.type === 'error' ? "destructive" : "default"} 
                                className="mt-2 w-full"
                                onClick={() => setErrorPopup({ ...errorPopup, open: false })}
                            >
                                Okay
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full min-h-0">
                
                {/* Left Panel: Camera & Controls */}
                <div className="flex flex-col gap-6 min-h-0">
                    <Card className="flex-1 flex flex-col overflow-hidden bg-zinc-950 dark:bg-zinc-950 border-zinc-800 shadow-xl">
                         {isCapturing ? (
                            <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden group">
                                <Webcam
                                    ref={webcamRef}
                                    screenshotFormat="image/jpeg"
                                    className="w-full h-full object-cover"
                                    videoConstraints={{ facingMode: "user" }}
                                />
                                <div className="absolute top-4 right-4 flex items-center gap-2">
                                     <span className="flex h-3 w-3">
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                    </span>
                                    <Badge variant="destructive" className="bg-red-600/90 backdrop-blur-sm border-0 font-mono tracking-wider">LIVE</Badge>
                                </div>
                                <div className="absolute inset-0 border-[6px] border-white/10 pointer-events-none rounded-lg z-10"></div>
                                {/* Scanning line animation */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-green-400/50 shadow-[0_0_15px_rgba(74,222,128,0.5)] animate-[scan_3s_ease-in-out_infinite] z-20 pointer-events-none"></div>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center bg-zinc-900/50 p-12 text-center gap-4">
                                <div className="h-24 w-24 rounded-3xl bg-zinc-800/50 flex items-center justify-center mb-2 shadow-inner border border-zinc-700/50">
                                    <Camera className="h-10 w-10 text-zinc-400" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-xl font-semibold text-zinc-200">Camera Inactive</h3>
                                    <p className="text-sm text-zinc-400 max-w-[250px] mx-auto">Select a class below and start the session to activate the camera.</p>
                                </div>
                            </div>
                        )}
                    </Card>

                    <Card className="shrink-0 border-border/60 shadow-lg">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <div className="h-6 w-1 bg-primary rounded-full"></div>
                                Session Controls
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {!isCapturing ? (
                                <div className="flex gap-4">
                                    <div className="flex-1">
                                        <select 
                                            className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all hover:border-primary/50"
                                            value={classId}
                                            onChange={(e) => setClassId(e.target.value)}
                                        >
                                            <option value="">Select a Class...</option>
                                            {classes.map((c) => (
                                                <option key={c.id} value={c.id}>{c.course_name} ({c.course_code})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <Button onClick={startSession} disabled={!classId} size="lg" className="px-8 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
                                        <Play className="mr-2 h-4 w-4 fill-current" /> Start Session
                                    </Button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-4">
                                    <Button 
                                        variant="outline" 
                                        size="lg"
                                        className="border-yellow-200 bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-400 hover:scale-[1.02] transition-transform" 
                                        onClick={notifyLateStudents}
                                    >
                                        <Bell className="mr-2 h-4 w-4 animate-swing" /> Notify Late Students
                                    </Button>
                                    <Button 
                                        variant="destructive" 
                                        size="lg"
                                        className="shadow-lg shadow-red-500/20 hover:shadow-red-500/30 hover:scale-[1.02] transition-transform" 
                                        onClick={stopSession}
                                    >
                                        <Square className="mr-2 h-4 w-4 fill-current" /> End Session
                                    </Button>
                                    <div className="col-span-2 text-center">
                                         <p className="text-xs text-muted-foreground animate-pulse">
                                            System is automatically marking students present...
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Panel: Logs */}
                <Card className="flex flex-col h-[calc(100vh-6rem)] lg:h-auto overflow-hidden border-border/60 shadow-lg relative bg-background/50 backdrop-blur-sm">
                    <CardHeader className="pb-3 border-b border-border/40 bg-muted/20">
                        <div className="flex items-center justify-between">
                            <div className="space-y-1">
                                <CardTitle className="flex items-center gap-2">
                                    Attendance Live Feed
                                    <Badge variant="outline" className="ml-2 bg-background">{logs.length} Scanned</Badge>
                                </CardTitle>
                                <CardDescription>Real-time updates as students enter</CardDescription>
                            </div>
                            <div className="flex items-center space-x-1 text-xs text-muted-foreground bg-background/50 px-2 py-1 rounded-md border border-border/50">
                                <div className="h-2 w-2 rounded-full bg-green-500"></div> <span>Present</span>
                                <div className="h-2 w-2 rounded-full bg-yellow-500 ml-2"></div> <span>Late</span>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 flex-1 min-h-0 bg-muted/5">
                        <div className="h-full overflow-y-auto custom-scrollbar">
                            <div className="p-4 space-y-3">
                                {logs.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center text-center h-64 text-muted-foreground gap-3">
                                        <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                                            <UserX className="h-8 w-8 opacity-50" />
                                        </div>
                                        <p>No students detected yet.</p>
                                        {isCapturing && <p className="text-xs animate-pulse text-indigo-500">Scanning in progress...</p>}
                                    </div>
                                ) : (
                                    logs.map((log, i) => (
                                        <div key={i} className="group flex flex-col md:flex-row md:items-center gap-4 p-3 bg-card border rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:border-primary/20 animate-in slide-in-from-top-2 fade-in">
                                            <div className="relative">
                                                {log.image ? (
                                                    <img src={`http://localhost:8000/${log.image}`} alt={log.name} className="h-12 w-12 rounded-full object-cover border-2 border-background shadow-sm group-hover:scale-105 transition-transform" />
                                                ) : (
                                                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 flex items-center justify-center text-lg font-bold text-indigo-600 dark:text-indigo-300 border-2 border-background shadow-sm">
                                                        {log.name.charAt(0)}
                                                    </div>
                                                )}
                                                <div className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-background flex items-center justify-center ${
                                                    log.status === 'TOO_LATE' || log.status === 'ABSENT' ? 'bg-red-500 text-white' :
                                                    log.status === 'LATE' ? 'bg-yellow-500 text-white' :
                                                    'bg-green-500 text-white'
                                                }`}>
                                                    {log.status === 'LATE' || log.status === 'TOO_LATE' ? <Clock size={10} /> : <CheckCircle2 size={10} />}
                                                </div>
                                            </div>
                                            
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="font-semibold text-sm truncate">{log.name}</h4>
                                                    <span className="text-xs font-mono text-muted-foreground">{log.time}</span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                                    <Badge variant="outline" className={`${
                                                        log.status === 'TOO_LATE' ? 'border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300' :
                                                        log.status === 'LATE' ? 'border-yellow-200 bg-yellow-50 text-yellow-700 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-300' :
                                                        'border-green-200 bg-green-50 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300'
                                                    }`}>
                                                        {log.status.replace('_', ' ')}
                                                    </Badge>
                                                    {log.message && (
                                                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                            {log.status === 'LATE' && <Bell size={10} />} {log.message}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
