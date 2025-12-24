import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Loader2, CalendarX2, Filter, Download, ArrowUpDown, CalendarCheck, Clock, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface AttendanceRecord {
    id: number;
    date: string;
    status: string;
    class_name: string;
    course_code: string;
    session_id: number;
}

export default function StudentAttendance() {
    const [history, setHistory] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [filteredHistory, setFilteredHistory] = useState<AttendanceRecord[]>([]);
    
    // Filter States
    const [statusFilter, setStatusFilter] = useState<string | null>(null);
    const [classFilter, setClassFilter] = useState<string | null>(null);
    
    // Stats
    const [stats, setStats] = useState({ present: 0, absent: 0, late: 0, percentage: 0 });

    useEffect(() => {
        fetchHistory();
    }, []);

    useEffect(() => {
        // Apply Filters
        let res = [...history];
        if (statusFilter) {
            res = res.filter(r => r.status === statusFilter);
        }
        if (classFilter) {
            res = res.filter(r => r.class_name === classFilter);
        }
        setFilteredHistory(res);
    }, [history, statusFilter, classFilter]);

    const fetchHistory = async () => {
        try {
            const res = await api.get("/students/me/attendance");
            const data = res.data;
            setHistory(data);
            
            // Calculate Stats
            const present = data.filter((r: any) => r.status === 'PRESENT').length;
            const late = data.filter((r: any) => r.status === 'LATE').length;
            const absent = data.filter((r: any) => r.status === 'ABSENT').length;
            const total = data.length;
            
            setStats({
                present,
                late,
                absent,
                percentage: total > 0 ? Math.round(((present + late) / total) * 100) : 0
            });
            
        } catch (error) {
            console.error("Failed to fetch attendance:", error);
        } finally {
            setLoading(false);
        }
    };

    const uniqueClasses = Array.from(new Set(history.map(r => r.class_name)));

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PRESENT':
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-900/50"><CheckCircle2 className="w-3 h-3 mr-1" /> Present</Badge>;
            case 'ABSENT':
                return <Badge variant="destructive" className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-900/50"><XCircle className="w-3 h-3 mr-1" /> Absent</Badge>;
            case 'LATE':
                return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-900/50"><AlertCircle className="w-3 h-3 mr-1" /> Late</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-10">
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                     <h1 className="text-3xl font-bold tracking-tight text-foreground">Attendance History</h1>
                     <p className="text-muted-foreground mt-1">Track your attendance records across all courses.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => {}}>
                        <Download className="mr-2 h-4 w-4" /> Export Report
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="shadow-sm border-l-4 border-l-primary">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
                        <CalendarCheck className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{history.length}</div>
                        <p className="text-xs text-muted-foreground">Recorded sessions</p>
                    </CardContent>
                </Card>
                <Card className="shadow-sm border-l-4 border-l-green-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Present</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.present}</div>
                        <p className="text-xs text-muted-foreground">On-time attendance</p>
                    </CardContent>
                </Card>
                <Card className="shadow-sm border-l-4 border-l-red-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Missed/Absent</CardTitle>
                        <XCircle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.absent}</div>
                        <p className="text-xs text-muted-foreground">Sessions missed</p>
                    </CardContent>
                </Card>
                <Card className="shadow-sm border-l-4 border-l-yellow-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Overall Rate</CardTitle>
                        <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.percentage}%</div>
                        <div className="w-full bg-secondary h-1.5 rounded-full mt-2 overflow-hidden">
                            <div 
                                className={cn("h-full rounded-full transition-all duration-500", 
                                    stats.percentage >= 75 ? "bg-green-500" : stats.percentage >= 50 ? "bg-yellow-500" : "bg-red-500"
                                )} 
                                style={{ width: `${stats.percentage}%` }}
                            />
                        </div>
                    </CardContent>
                </Card>
            </div>
             
             {/* Content Area */}
             <Card className="shadow-md border-border/60">
                <CardHeader className="pb-3 border-b bg-muted/30">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <CardTitle>Detailed Log</CardTitle>
                            <CardDescription>View detailed records sorted by date.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            {/* Class Filter */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className={cn("h-8 border-dashed", classFilter && "bg-secondary")}>
                                        <Filter className="mr-2 h-3.5 w-3.5" />
                                        {classFilter || "All Classes"}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[180px]">
                                    <DropdownMenuLabel>Filter by Class</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => setClassFilter(null)}>
                                        All Classes
                                    </DropdownMenuItem>
                                    {uniqueClasses.map(c => (
                                        <DropdownMenuItem key={c} onClick={() => setClassFilter(c)}>
                                            {c}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>

                             {/* Status Filter */}
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className={cn("h-8 border-dashed", statusFilter && "bg-secondary")}>
                                        <Filter className="mr-2 h-3.5 w-3.5" />
                                        {statusFilter || "All Status"}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[150px]">
                                    <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => setStatusFilter(null)}>All Status</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setStatusFilter("PRESENT")}>Present</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setStatusFilter("ABSENT")}>Absent</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setStatusFilter("LATE")}>Late</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            
                            {(classFilter || statusFilter) && (
                                <Button variant="ghost" size="sm" onClick={() => {
                                    setClassFilter(null);
                                    setStatusFilter(null);
                                }} className="h-8 px-2 lg:px-3 text-muted-foreground hover:text-foreground">
                                    Reset
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {filteredHistory.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground bg-muted/10">
                            <div className="p-4 bg-muted rounded-full mb-3">
                                <CalendarX2 size={32} className="opacity-50" />
                            </div>
                            <p className="text-lg font-medium">No records found</p>
                            <p className="text-sm">Try adjusting your filters.</p>
                        </div>
                    ) : (
                        <div className="relative w-full overflow-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                                        <TableHead className="w-[200px]">Date</TableHead>
                                        <TableHead>Course</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Time Recorded</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredHistory.map((record) => (
                                        <TableRow key={record.id} className="group hover:bg-muted/40 transition-colors">
                                            <TableCell className="font-medium">
                                                <div className="flex flex-col">
                                                    <span>{formatDate(record.date)}</span>
                                                    <span className="text-xs text-muted-foreground font-normal">{new Date(record.date).toLocaleDateString('en-US', { weekday: 'long' })}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-semibold text-foreground">{record.class_name}</span>
                                                    <span className="text-xs text-primary font-mono bg-primary/10 w-fit px-1.5 rounded mt-0.5">
                                                        {record.course_code}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {getStatusBadge(record.status)}
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-xs text-muted-foreground">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Clock size={12} />
                                                    {formatTime(record.date)}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
                <div className="px-6 py-4 border-t bg-muted/20 text-xs text-muted-foreground flex justify-between items-center">
                    <span>Showing {filteredHistory.length} of {history.length} records</span>
                    <div className="flex gap-2">
                        {/* Pagination placeholders */}
                        <Button variant="outline" size="sm" disabled className="h-7 text-xs">Previous</Button>
                        <Button variant="outline" size="sm" disabled className="h-7 text-xs">Next</Button>
                    </div>
                </div>
             </Card>
        </div>
    )
}
