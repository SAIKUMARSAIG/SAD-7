import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download, Filter, Search, RefreshCcw } from "lucide-react";


export default function AttendanceReports() {
    const [records, setRecords] = useState<any[]>([]);
    const [classes, setClasses] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    
    // Filters
    const [filters, setFilters] = useState({
        classId: "",
        studentName: "",
        status: "ALL",
        startDate: "",
        endDate: ""
    });

    useEffect(() => {
        fetchClasses();
        // Don't fetch initial records to avoid massive load? Or maybe fetch recent.
        // Let's fetch recent 500 automatically on load.
        fetchRecords();
    }, []);

    const fetchClasses = async () => {
        try {
            const res = await api.get("/classes/my-classes");
            setClasses(res.data);
        } catch (error) {
            console.error("Failed to fetch classes", error);
        }
    };

    const fetchRecords = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.classId && filters.classId !== "ALL") params.append("class_id", filters.classId);
            if (filters.studentName) params.append("student_name", filters.studentName);
            if (filters.status && filters.status !== "ALL") params.append("status", filters.status);
            if (filters.startDate) params.append("start_date", filters.startDate);
            if (filters.endDate) params.append("end_date", filters.endDate);

            const res = await api.get(`/teachers/me/attendance-records?${params.toString()}`);
            setRecords(res.data);
        } catch (error) {
            console.error("Failed to fetch records", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const handleReset = () => {
        setFilters({
            classId: "",
            studentName: "",
            status: "ALL",
            startDate: "",
            endDate: ""
        });
        // Optionally trigger fetch filters immediately after reset state update (might need effect or direct call)
        // For simplicity, user hits Search after reset or we trigger it.
        // Let's just define filters and user presses Search.
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PRESENT':
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-900/50">Present</Badge>;
            case 'ABSENT':
                return <Badge variant="destructive" className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-900/50">Absent</Badge>;
            case 'LATE':
                return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-900/50">Late</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-10">
            <div>
                <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-green-600 to-teal-500 bg-clip-text text-transparent">Attendance Reports</h1>
                <p className="text-muted-foreground mt-1">Filter and analyze student attendance records.</p>
            </div>

            {/* Filter Section */}
            <Card className="border-border/60 shadow-lg bg-card/40 backdrop-blur-sm">
                <CardHeader className="pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Filter className="w-5 h-5 text-primary" />
                        Filter Records
                    </CardTitle>
                    <CardDescription>Narrow down results by class, student, or date range.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* Class Filter */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground ml-1">Class</label>
                            <Select 
                                value={filters.classId} 
                                onValueChange={(val: string) => handleFilterChange("classId", val)}
                            >
                                <SelectTrigger className="bg-background/50">
                                    <SelectValue placeholder="All Classes" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Classes</SelectItem>
                                    {classes.map((c) => (
                                        <SelectItem key={c.id} value={c.id.toString()}>
                                            {c.course_name} ({c.course_code})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Student Search */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground ml-1">Student Name</label>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input 
                                    placeholder="Search by name..." 
                                    className="pl-9 bg-background/50"
                                    value={filters.studentName}
                                    onChange={(e) => handleFilterChange("studentName", e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Status Filter */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground ml-1">Status</label>
                             <Select 
                                value={filters.status} 
                                onValueChange={(val: string) => handleFilterChange("status", val)}
                            >
                                <SelectTrigger className="bg-background/50">
                                    <SelectValue placeholder="All Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Status</SelectItem>
                                    <SelectItem value="PRESENT">Present</SelectItem>
                                    <SelectItem value="ABSENT">Absent</SelectItem>
                                    <SelectItem value="LATE">Late</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Date Range - Simplified */}
                         <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground ml-1">Date (From - To)</label>
                            <div className="flex gap-2">
                                <Input 
                                    type="date" 
                                    className="bg-background/50 text-xs px-2"
                                    value={filters.startDate}
                                    onChange={(e) => handleFilterChange("startDate", e.target.value)}
                                />
                                <Input 
                                    type="date" 
                                    className="bg-background/50 text-xs px-2"
                                    value={filters.endDate}
                                    onChange={(e) => handleFilterChange("endDate", e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                     <div className="flex justify-end gap-2 mt-6">
                        <Button variant="outline" onClick={handleReset} className="hover:bg-muted">
                            <RefreshCcw className="w-4 h-4 mr-2" />
                            Reset
                        </Button>
                        <Button onClick={fetchRecords} disabled={loading} className="bg-green-600 hover:bg-green-700 text-white min-w-[120px]">
                            {loading ? "Loading..." : (
                                <>
                                    <Search className="w-4 h-4 mr-2" />
                                    Apply Filters
                                </>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Results Table */}
            <Card className="border-border/60 shadow-md overflow-hidden bg-card/60 backdrop-blur-md">
                <CardHeader className="flex flex-row items-center justify-between py-4 border-b bg-muted/20">
                    <div className="space-y-1">
                        <CardTitle className="text-lg">Records Found</CardTitle>
                        <CardDescription>Showing {records.length} results</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" className="hidden sm:flex">
                        <Download className="w-4 h-4 mr-2" />
                        Export to CSV
                    </Button>
                </CardHeader>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-muted/40">
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Student</TableHead>
                                <TableHead>Class</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Time</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {records.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                                        No records found matching your filters.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                records.map((record) => (
                                    <TableRow key={record.id} className="hover:bg-muted/30">
                                        <TableCell className="font-medium whitespace-nowrap">
                                            {new Date(record.date).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-semibold">{record.student_name}</span>
                                                <span className="text-xs text-muted-foreground font-mono">{record.roll_number}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span>{record.class_name}</span>
                                                <span className="text-xs text-primary/80 font-mono">{record.course_code}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {getStatusBadge(record.status)}
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                                            {new Date(record.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </Card>
        </div>
    );
}
