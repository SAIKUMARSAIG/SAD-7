import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, LabelList, RadialBarChart, RadialBar } from 'recharts';
import { motion } from "framer-motion";
import { BookOpen, CheckCircle, XCircle, AlertCircle, GraduationCap, Clock } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface DashboardStats {
    total_classes: number;
    attended: number;
    missed: number;
    percentage: number;
    weekly_data: { name: string; classes: number; attended: number }[];
    pie_data: { name: string; value: number }[];
    subject_performance: { subject: string; attended: number; total: number }[];
    daily_consistency: { day: number; status: number }[];
    monthly_attendance: { name: string; attendance: number }[];
    late_count: number;
    eligibility_status: string;
    calendar_data: { date: string; status: string }[];
}

export default function StudentDashboard() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState<string>("");

    useEffect(() => {
        fetchDashboardStats();
    }, []);

    const fetchDashboardStats = async () => {
        try {
            await new Promise(resolve => setTimeout(resolve, 800)); // Artificial delay for smooth entry
            const res = await api.get("/students/me/dashboard");
            setStats(res.data);
        } catch (error) {
            console.error("Failed to fetch dashboard stats:", error);
        } finally {
            setLoading(false);
        }
    };

    // Calculate months derived state
    const calendarMonths = stats && stats.calendar_data ? getCalendarMonths(stats.calendar_data) : [];
    
    // Set default month to the most recent one (usually the last one in the list or current month)
    useEffect(() => {
        if (calendarMonths.length > 0 && !selectedMonth) {
            // Default to the last month (current month usually at end of list if sorted chronologically)
            // Or find one that matches current month string
            const current = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
            const found = calendarMonths.find(m => m.name === current);
            if (found) {
                setSelectedMonth(found.name);
            } else {
                 setSelectedMonth(calendarMonths[calendarMonths.length - 1].name);
            }
        }
    }, [calendarMonths, selectedMonth]);

    const displayedMonth = calendarMonths.find(m => m.name === selectedMonth) || (calendarMonths.length > 0 ? calendarMonths[calendarMonths.length - 1] : null);

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const item = {
        hidden: { y: 20, opacity: 0 },
        show: { y: 0, opacity: 1 }
    };

    const radialData = stats ? [
        { name: 'Missed', value: 100, fill: '#eee' },
        { name: 'Attended', value: stats.percentage, fill: 'hsl(var(--primary))' }
    ] : [];

    if (loading) {
        return (
            <div className="space-y-6">
                 <div className="h-8 w-48 animate-pulse bg-muted rounded-md" />
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                        <Skeleton key={i} className="h-32 w-full rounded-xl" />
                    ))}
                 </div>
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <Skeleton className="col-span-4 h-[400px] rounded-xl" />
                    <Skeleton className="col-span-3 h-[400px] rounded-xl" />
                 </div>
            </div>
        );
    }

    if (!stats) return <div className="text-red-500">Failed to load data</div>;

    return (
        <motion.div 
            className="space-y-6 p-1 pb-10"
            variants={container}
            initial="hidden"
            animate="show"
        >
            <motion.div variants={item} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-foreground bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Student Dashboard</h2>
                    <p className="text-muted-foreground mt-1">Track your attendance, eligibility, and performance.</p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-lg border shadow-sm">
                    <GraduationCap className={`h-5 w-5 ${stats.percentage >= 75 ? "text-green-500" : "text-yellow-500"}`} />
                    <span className="font-semibold text-sm">Eligibility: </span>
                    <span className={`text-sm font-bold ${stats.percentage >= 75 ? "text-green-600" : "text-yellow-600"}`}>{stats.eligibility_status || "Unknown"}</span>
                </div>
            </motion.div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard 
                    variants={item}
                    title="Total Classes" 
                    value={stats.total_classes.toString()} 
                    icon={<BookOpen className="h-4 w-4 text-primary" />}
                    className="border-l-4 border-l-primary"
                />
                <StatCard 
                    variants={item}
                    title="Classes Attended" 
                    value={stats.attended.toString()} 
                    icon={<CheckCircle className="h-4 w-4 text-primary" />}
                    className="border-l-4 border-l-primary"
                />
                <StatCard 
                    variants={item}
                    title="Late Arrivals" 
                    value={(stats.late_count || 0).toString()} 
                    icon={<Clock className="h-4 w-4 text-orange-500" />}
                    className="border-l-4 border-l-orange-500"
                />
                <StatCard 
                    variants={item}
                    title="Classes Missed" 
                    value={stats.missed.toString()} 
                    icon={<XCircle className="h-4 w-4 text-destructive" />}
                    className="border-l-4 border-l-destructive"
                />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-4">
                    <Card className="hover:shadow-lg transition-all duration-300 border-none bg-card backdrop-blur-sm ring-1 ring-border h-full">
                        <CardHeader>
                            <CardTitle>Monthly Attendance Progress</CardTitle>
                        </CardHeader>
                        <CardContent className="pl-2">
                            <ResponsiveContainer width="100%" height={350}>
                                <AreaChart data={stats.monthly_attendance}>
                                    <defs>
                                        <linearGradient id="colorMonthly" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                    <Area type="monotone" dataKey="attendance" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorMonthly)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-3">
                    <Card className="hover:shadow-lg transition-all duration-300 border-none bg-card backdrop-blur-sm ring-1 ring-border h-full">
                        <CardHeader>
                            <CardTitle>Attendance Gauge</CardTitle>
                            <CardDescription>Target: 75% for Eligibility</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[300px] w-full flex flex-col items-center justify-center relative">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadialBarChart 
                                        innerRadius="60%" 
                                        outerRadius="100%" 
                                        barSize={20} 
                                        data={radialData} 
                                        startAngle={180} 
                                        endAngle={0}
                                        cy="70%"
                                    >
                                        <RadialBar
                                            label={{ position: 'insideStart', fill: '#fff' }}
                                            background
                                            dataKey="value"
                                            cornerRadius={10}
                                        />  
                                    </RadialBarChart>
                                </ResponsiveContainer>
                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 translate-y-4 text-center">
                                    <span className="text-4xl font-bold">{stats.percentage}%</span>
                                    <p className="text-xs text-muted-foreground">Current Rate</p>
                                </div>
                                <div className="w-full mt-4 px-8">
                                    <div className="flex justify-between text-xs mb-1">
                                        <span>0%</span>
                                        <span>Target (75%)</span>
                                        <span>100%</span>
                                    </div>
                                    <Progress value={stats.percentage} className={`h-2 ${stats.percentage < 75 ? "bg-red-100 dark:bg-red-900" : "bg-green-100 dark:bg-green-900"}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

             <div className="grid gap-4 md:grid-cols-2">
                 <motion.div variants={item}>
                    <Card className="h-full">
                        <CardHeader>
                            <CardTitle>Subject-Wise Breakdown</CardTitle>
                            <CardDescription>Identify weak subjects</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={stats.subject_performance} layout="vertical" margin={{ left: 20, right: 20 }}>
                                        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.3} />
                                        <XAxis type="number" domain={[0, 100]} hide />
                                        <YAxis dataKey="subject" type="category" width={80} axisLine={false} tickLine={false} style={{ fontSize: '12px' }} />
                                        <Tooltip cursor={{fill: 'var(--muted)'}} contentStyle={{ borderRadius: '8px' }} />
                                        <Bar dataKey="attended" fill="hsl(var(--chart-4))" radius={[0, 4, 4, 0]} barSize={20}>
                                             <LabelList dataKey="attended" position="right" formatter={(val: any) => `${val}%`} style={{ fontSize: '11px', fill: 'var(--foreground)' }} />
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                 </motion.div>
                
                  {/* Calendar Heatmap */}
                   <motion.div variants={item}>
                    <Card className="h-full flex flex-col">
                        <CardHeader>
                            <CardTitle>Attendance Calendar</CardTitle>
                            <CardDescription>History (Last 90 Days)</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 overflow-y-auto custom-scrollbar p-0">
                            <div className="space-y-6 p-4">
                            <div className="space-y-6 p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="text-sm font-semibold sticky top-0 bg-background py-1">
                                        {displayedMonth ? displayedMonth.name : "Select Month"}
                                    </h4>
                                    <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                                        <SelectTrigger className="w-[180px] h-8 text-xs">
                                            <SelectValue placeholder="Select Month" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {calendarMonths.map((m, idx) => (
                                                <SelectItem key={idx} value={m.name} className="text-xs">{m.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {displayedMonth && (
                                    <div>
                                        <div className="grid grid-cols-7 gap-1 text-center">
                                            {/* Days Header */}
                                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                                                <div key={i} className="text-[10px] text-muted-foreground font-medium">{d}</div>
                                            ))}
                                            
                                            {/* Empty slots for start offset */}
                                            {Array.from({ length: getDayOfWeek(displayedMonth.days[0].date) }).map((_, i) => (
                                                <div key={`empty-${i}`} />
                                            ))}

                                            {/* Days */}
                                            {displayedMonth.days.map((day, i) => (
                                                <div 
                                                    key={i} 
                                                    className={`
                                                        aspect-square rounded-sm flex items-center justify-center text-[10px] font-medium border transition-colors
                                                        ${day.status === 'PRESENT' ? 'bg-green-500/20 text-green-700 border-green-500/30 dark:bg-green-900/30 dark:text-green-400' : 
                                                          day.status === 'LATE' ? 'bg-orange-500/20 text-orange-700 border-orange-500/30 dark:bg-orange-900/30 dark:text-orange-400' : 
                                                          day.status === 'ABSENT' ? 'bg-red-500/20 text-red-700 border-red-500/30 dark:bg-red-900/30 dark:text-red-400' : 
                                                          'bg-secondary/30 text-muted-foreground border-transparent'}
                                                    `}
                                                    title={`${day.date}: ${day.status}`}
                                                >
                                                    {parseInt(day.date.split('-')[2])}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            </div>
                            <div className="p-4 pt-0 text-[10px] flex gap-3 text-muted-foreground justify-center">
                                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Present</span>
                                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> Absent</span>
                                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-orange-500"></div> Late</span>
                            </div>
                        </CardContent>
                    </Card>
                 </motion.div>
             </div>
        </motion.div>
    )
}

function StatCard({ title, value, trend, trendColor, icon, className, variants }: { title: string, value: string, trend?: string, trendColor?: string, icon?: React.ReactNode, className?: string, variants?: any }) {
    return (
        <motion.div variants={variants}>
            <Card className={`hover:scale-105 transition-transform duration-200 shadow-sm hover:shadow-md ${className}`}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                    {icon}
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{value}</div>
                    {trend && (
                        <div className="flex items-center mt-1">
                            {trend === "Needs Attention" && <AlertCircle className="h-3 w-3 mr-1 text-red-500" />}
                            <p className={`text-xs ${trendColor || "text-muted-foreground"} font-medium`}>
                                {trend}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    )
}

function getCalendarMonths(data: { date: string; status: string }[]) {
    if (!data) return [];
    const months: { [key: string]: { date: string; status: string }[] } = {};
    
    data.forEach(day => {
        const parts = day.date.split('-');
        const year = parseInt(parts[0]);
        const month = parseInt(parts[1]) - 1; 
        
        const dateObj = new Date(year, month, 1);
        const monthKey = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
        
        if (!months[monthKey]) months[monthKey] = [];
        months[monthKey].push(day);
    });
    
    // Sort months? The data is already sorted by date, so keys insertion order roughly follows.
    // Object.entries traversal order is generally insertion order for string keys in modern JS.
    // To be safe, we might want to rely on the array order.
    // But since data is 90 days continuous, it's fine.
    
    return Object.keys(months).map(key => ({ name: key, days: months[key] }));
}

function getDayOfWeek(dateStr: string) {
     const parts = dateStr.split('-');
     // Date(year, monthIndex, day)
     return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2])).getDay();
}
