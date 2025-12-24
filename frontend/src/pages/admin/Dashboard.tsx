"use client"

import { useEffect, useState, type ReactNode } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, UserCog, TrendingUp, BookOpen} from "lucide-react";

import { 
    PieChart, Pie, Cell, Label, 
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, LineChart, Line, Legend, LabelList
} from "recharts";

interface AdminStats {
    total_students: number;
    total_teachers: number;
    attendance_rate: number;
    total_classes: number;
    attendance_distribution: { name: string; value: number; fill: string }[];
    dept_attendance: { name: string; attendance: number }[];
    monthly_trends: { name: string; attendance: number }[];
    teacher_activity: { name: string; classes: number; sessions: number }[];
    system_load: { time: string; load: number }[];
    top_classes: { class: string; rate: number }[];
    device_usage: { name: string; value: number }[];
}



export default function AdminDashboard() {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
             try {
                 const res = await api.get("/admin/stats");
                 setStats(res.data);
             } catch (e) {
                 console.error("Failed to fetch stats", e);
             } finally {
                 setLoading(false);
             }
        };
        fetchStats();
    }, []);

    if (loading) {
         return (
            <div className="space-y-6">
                <div className="h-8 w-48 animate-pulse bg-muted rounded-md" />
                <div className="grid gap-4 md:grid-cols-4">
                   {[...Array(4)].map((_, i) => (
                       <Skeleton key={i} className="h-32 w-full rounded-xl" />
                   ))}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                    <Skeleton className="h-[300px] w-full rounded-xl" />
                    <Skeleton className="h-[300px] w-full rounded-xl" />
                </div>
           </div>
        );
    }

    if (!stats) return <div>Failed to load</div>;

    return (
        <div className="space-y-6 animate-in fade-in-50 duration-500">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Admin Overview</h2>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                 <StatCard title="Total Students" value={stats.total_students.toString()} icon={<Users className="h-4 w-4 text-primary"/>} description="+12% from last month" />
                 <StatCard title="Total Teachers" value={stats.total_teachers.toString()} icon={<UserCog className="h-4 w-4 text-primary"/>} description="+2 new hired" />
                 <StatCard title="Avg Attendance" value={`${stats.attendance_rate}%`} icon={<TrendingUp className="h-4 w-4 text-primary"/>} description="Daily average" />
                 <StatCard title="Active Classes" value={(stats.total_classes || 42).toString()} icon={<BookOpen className="h-4 w-4 text-primary"/>} description="Currently running" />
            </div>

            {/* Row 1: Overall Attendance & Monthly Trends */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                {stats.attendance_distribution?.some(d => d.value > 0) && (
                <Card className="col-span-3 flex flex-col">
                    <CardHeader className="items-center pb-0">
                        <CardTitle>Overall Attendance</CardTitle>
                        <CardDescription>Status Distribution</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 pb-0">
                         <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                    <Pie
                                        data={stats.attendance_distribution}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={60}
                                        outerRadius={85}
                                        strokeWidth={5}
                                    >
                                        <Label
                                            content={({ viewBox }) => {
                                                if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                                                    return (
                                                        <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                                                            <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-3xl font-bold">{stats.attendance_rate}%</tspan>
                                                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 24} className="fill-muted-foreground text-xs">Attendance</tspan>
                                                        </text>
                                                    )
                                                }
                                            }}
                                        />
                                        {(stats.attendance_distribution || []).map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                        ))}
                                    </Pie>
                                    <Legend verticalAlign="bottom" height={36}/>
                                </PieChart>
                            </ResponsiveContainer>
                         </div>
                    </CardContent>
                </Card>
                )}

                {stats.monthly_trends?.some(d => d.attendance > 0) && (
                <Card className="col-span-4">
                     <CardHeader>
                        <CardTitle>Monthly Attendance Trends</CardTitle>
                        <CardDescription>Average Percentage (Last 6 Months)</CardDescription>
                     </CardHeader>
                     <CardContent>
                        <div className="h-[250px] w-full">
                             <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={stats.monthly_trends}>
                                    <defs>
                                        <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                    <YAxis axisLine={false} tickLine={false} domain={[0, 100]} />
                                    <Tooltip contentStyle={{ borderRadius: '8px' }} />
                                    <Area type="monotone" dataKey="attendance" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorAtt)" />
                                </AreaChart>
                             </ResponsiveContainer>
                        </div>
                     </CardContent>
                </Card>
                )}
            </div>

            {/* Row 2: Dept Attendance & Teacher Activity */}
            <div className="grid gap-4 md:grid-cols-2">
                {stats.dept_attendance?.length > 0 && stats.dept_attendance?.some(d => d.attendance > 0) && (
                <Card>
                    <CardHeader>
                        <CardTitle>Department-wise Attendance</CardTitle>
                        <CardDescription>Average Attendance Percentage</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.dept_attendance} barSize={30}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                    <YAxis axisLine={false} tickLine={false} domain={[0, 100]} />
                                    <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px' }} />
                                    <Bar dataKey="attendance" name="Avg %" fill="hsl(var(--chart-2))" radius={[4,4,0,0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                )}

                {stats.teacher_activity?.length > 0 && (
                 <Card>
                    <CardHeader>
                        <CardTitle>Teacher Activity Analytics</CardTitle>
                        <CardDescription>Sessions Conducted vs Classes Assigned</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.teacher_activity} layout="vertical" margin={{ left: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.3} />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={80} interval={0} fontSize={12} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} contentStyle={{ borderRadius: '8px' }} />
                                    <Legend />
                                    <Bar dataKey="sessions" name="Sessions" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={10} />
                                    <Bar dataKey="classes" name="Classes" fill="hsl(var(--muted))" radius={[0, 4, 4, 0]} barSize={10} />
                                </BarChart>
                             </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                )}
            </div>

            {/* Row 3: Top Classes & System Load */}
            <div className="grid gap-4 md:grid-cols-2">
                {stats.top_classes?.length > 0 && stats.top_classes?.some(c => c.rate > 0) && (
                <Card>
                    <CardHeader>
                        <CardTitle>Top Performing Classes</CardTitle>
                        <CardDescription>Classes with highest attendance rates</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[250px] w-full">
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.top_classes} layout="vertical" margin={{ left: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.3} />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="class" type="category" axisLine={false} tickLine={false} width={60} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="rate" fill="hsl(var(--chart-3))" radius={[0, 4, 4, 0]} barSize={20}>
                                        <LabelList dataKey="rate" position="right" fill="hsl(var(--foreground))" formatter={(val: any) => `${val}%`} />
                                    </Bar>
                                </BarChart>
                             </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                )}

                 {stats.system_load?.some(d => d.load > 0) && (
                 <Card>
                     <CardHeader>
                        <CardTitle>System Load</CardTitle>
                        <CardDescription>Active Sessions (Hourly)</CardDescription>
                     </CardHeader>
                     <CardContent>
                        <div className="h-[250px] w-full">
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={stats.system_load}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                                    <XAxis dataKey="time" axisLine={false} tickLine={false} />
                                    <YAxis axisLine={false} tickLine={false} />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="load" stroke="hsl(var(--primary))" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                                </LineChart>
                             </ResponsiveContainer>
                        </div>
                     </CardContent>
                </Card>
                )}
            </div>
        </div>
    )
}

function StatCard({ title, value, icon, description }: { title: string, value: string, trend?: string, icon?: ReactNode, description?: string }) {
    return (
        <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
            </CardContent>
        </Card>
    )
}
