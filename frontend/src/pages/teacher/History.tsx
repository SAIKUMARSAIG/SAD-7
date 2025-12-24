import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Info, Users, CheckCircle, XCircle } from "lucide-react";

export default function TeacherHistory() {
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const res = await api.get("/teachers/me/history");
            setHistory(res.data);
        } catch (error) {
            console.error("Failed to fetch history", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
         return (
            <div className="space-y-6 p-1">
                 <div className="h-8 w-48 animate-pulse bg-muted rounded-md" />
                 <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="h-24 w-full bg-muted/50 rounded-xl animate-pulse" />
                    ))}
                 </div>
            </div>
         )
    }

    return (
        <div className="space-y-6 p-1 animate-in fade-in duration-500">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">My History</h1>
                <p className="text-muted-foreground mt-1">View past attendance sessions and records.</p>
            </div>

            <div className="grid gap-4">
                {history.length === 0 ? (
                    <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed border-muted-foreground/20">
                        <Info className="h-10 w-10 mx-auto text-muted-foreground mb-3 opacity-50" />
                        <p className="text-muted-foreground">No attendance history found.</p>
                    </div>
                ) : (
                    history.map((session) => (
                        <Card key={session.id} className="hover:shadow-md transition-shadow bg-card border-border">
                            <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-2">
                                        <Badge variant="outline" className="font-mono bg-primary/10 text-primary border-primary/20">
                                            {session.course_code}
                                        </Badge>
                                        <h3 className="font-semibold text-lg">{session.course_name}</h3>
                                        <Badge variant={session.status === "ACTIVE" ? "default" : "secondary"} className={session.status === "ACTIVE" ? "bg-green-500 hover:bg-green-600" : ""}>
                                            {session.status}
                                        </Badge>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <Calendar className="h-4 w-4 text-muted-foreground/70" />
                                            {new Date(session.start_time).toLocaleDateString([], { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="h-4 w-4 text-muted-foreground/70" />
                                            {new Date(session.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 w-full sm:w-auto mt-2 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-t-0 border-border">
                                     <div className="flex flex-col items-center">
                                        <span className="text-xs text-muted-foreground font-medium mb-1">Total</span>
                                        <div className="flex items-center gap-1.5 font-bold text-foreground">
                                            <Users className="h-4 w-4 text-muted-foreground" />
                                            {session.total_students}
                                        </div>
                                    </div>
                                    <div className="h-8 w-px bg-border hidden sm:block" />
                                    <div className="flex flex-col items-center">
                                        <span className="text-xs text-muted-foreground font-medium mb-1">Present</span>
                                        <div className="flex items-center gap-1.5 font-bold text-green-500">
                                            <CheckCircle className="h-4 w-4" />
                                            {session.present_count}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-center">
                                        <span className="text-xs text-muted-foreground font-medium mb-1">Late</span>
                                        <div className="flex items-center gap-1.5 font-bold text-yellow-500">
                                            <Clock className="h-4 w-4" />
                                            {session.late_count || 0}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-center">
                                        <span className="text-xs text-muted-foreground font-medium mb-1">Absent</span>
                                        <div className="flex items-center gap-1.5 font-bold text-red-500">
                                            <XCircle className="h-4 w-4" />
                                            {session.absent_count}
                                        </div>
                                    </div>
                                    <Button variant="outline" size="sm" asChild>
                                        <a href={`/teacher/attendance/manual?sessionId=${session.id}&name=${encodeURIComponent(session.course_name)}`}>
                                            Manage
                                        </a>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    )
}
