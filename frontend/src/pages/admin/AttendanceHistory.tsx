"use client"

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { 
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, Legend, 
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, LabelList,
    RadialBar, RadialBarChart, ScatterChart, Scatter, ComposedChart
} from "recharts";
import { TrendingUp } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface AnalyticsData {
    daily_trend: { date: string; present: number; absent: number }[];
    hourly_dist: { hour: number; sessions: number }[];
    status_data: { name: string; value: number }[];
    dow_stats: { day: string; rate: number }[];
    reliability_data: { range: string; count: number }[];
    dept_absentism: { name: string; absent_rate: number }[];
    late_trend: { day: string; late: number }[];
    course_engagement: { course: string; rate: number }[];
    teacher_impact: { teacher: string; rate: number }[];
    weekly_overview: { week: string; rate: number }[];
    attendance_forecast: { week: string; actual?: number; projected?: number }[];
    attendance_vs_performance: { attendance: number; gpa: number }[];
    device_usage: { name: string; value: number }[];
}

const chartConfig = {
  users: {
    label: "Users",
  },
  student: {
    label: "Student",
    color: "hsl(var(--chart-1))",
  },
  teacher: {
    label: "Teacher",
    color: "hsl(var(--chart-2))",
  },
  admin: {
    label: "Admin",
    color: "hsl(var(--chart-3))",
  },
  guardian: {
    label: "Guardian",
    color: "hsl(var(--chart-4))",
  },
  other: {
    label: "Other",
    color: "hsl(var(--chart-5))",
  },
} satisfies ChartConfig;

const COLORS = ['hsl(var(--primary))', 'hsl(var(--destructive))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

export default function AttendanceHistory() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await api.get("/admin/attendance-analytics");
                setData(res.data);
            } catch (error) {
                console.error("Failed to load analytics", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="space-y-6">
                 <div className="h-8 w-48 animate-pulse bg-muted rounded-md" />
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[...Array(6)].map((_, i) => (
                        <Skeleton key={i} className="h-[300px] w-full rounded-xl" />
                    ))}
                 </div>
            </div>
        );
    }

    if (!data) return <div className="text-red-500">Failed to load data</div>;

    // Prepare data for Radial Chart
    const chartData = data.device_usage.map(item => {
        const key = item.name.toLowerCase();
        return {
            name: item.name,
            value: item.value,
            fill: `var(--color-${key})` // mapped by ChartContainer config
        };
    });
    // Fallback if keys don't match config exactly, we might need manual mapping or ensure config covers all.
    // Actually ChartContainer maps 'color-key' CSS vars based on config keys.
    // So if name is 'Student', key is 'student', color-student is set.


    return (
        <div className="space-y-6 animate-in fade-in-50 duration-500 p-1">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Attendance Analytics</h2>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                
                {/* 1. Daily Trend */}
                <Card className="col-span-2">
                    <CardHeader>
                        <CardTitle>Daily Attendance Trend</CardTitle>
                        <CardDescription>Present vs Absent (Last 14 Days)</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data.daily_trend}>
                                    <defs>
                                        <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                        </linearGradient>
                                        <linearGradient id="colorAbsent" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="date" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}/>
                                    <Area type="monotone" dataKey="present" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorPresent)" />
                                    <Area type="monotone" dataKey="absent" stroke="hsl(var(--destructive))" fillOpacity={1} fill="url(#colorAbsent)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* 4. Status Breakdown */}
                <Card>
                    <CardHeader>
                        <CardTitle>Status Breakdown</CardTitle>
                        <CardDescription>Overall Distribution</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={data.status_data}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {data.status_data.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.name === 'PRESENT' ? 'hsl(var(--primary))' : entry.name === 'ABSENT' ? 'hsl(var(--destructive))' : 'hsl(var(--chart-3))'} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* 2. Weekly Overview */}
                <Card>
                    <CardHeader>
                        <CardTitle>Weekly Attendance Rate</CardTitle>
                        <CardDescription>Last 8 Weeks</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.weekly_overview}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <XAxis dataKey="week" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="rate" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                 {/* 7. Student Reliability */}
                 <Card>
                    <CardHeader>
                        <CardTitle>Student Reliability</CardTitle>
                        <CardDescription>Attendance Groups</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.reliability_data}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <XAxis dataKey="range" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="count" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                 {/* 8. Day of Week Analysis */}
                 <Card>
                    <CardHeader>
                        <CardTitle>Day of Week Analysis</CardTitle>
                        <CardDescription>Avg Attendance Rate</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data.dow_stats}>
                                    <PolarGrid />
                                    <PolarAngleAxis dataKey="day" />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                                    <Radar name="Rate" dataKey="rate" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.6} />
                                    <Tooltip />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                 {/* 6. Late Arrival Trend */}
                 <Card className="col-span-1 md:col-span-2 lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Late Arrivals</CardTitle>
                        <CardDescription>Trend over last 7 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[200px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data.late_trend}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <XAxis dataKey="day" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="late" stroke="hsl(var(--chart-3))" strokeWidth={3} dot={{r: 4}} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* 5. Dept Absenteeism */}
                <Card className="col-span-1 md:col-span-1 lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Dept Absenteeism</CardTitle>
                        <CardDescription>Highest Absence Rates (%)</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.dept_absentism} layout="vertical" margin={{ left: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.2} />
                                    <XAxis type="number" domain={[0, 100]} hide />
                                    <YAxis dataKey="name" type="category" width={80} tickLine={false} axisLine={false} fontSize={12} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="absent_rate" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} barSize={20} />
                                </BarChart>
                             </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                 {/* 8. Course Engagement */}
                 <Card className="col-span-1 md:col-span-1 lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Low Engagement Courses</CardTitle>
                        <CardDescription>Lowest Attendance Rates</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.course_engagement} layout="vertical" margin={{ left: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.2} />
                                    <XAxis type="number" domain={[0, 100]} hide />
                                    <YAxis dataKey="course" type="category" width={80} tickLine={false} axisLine={false} fontSize={12} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="rate" fill="hsl(var(--chart-5))" radius={[0, 4, 4, 0]} barSize={20}>
                                         <LabelList dataKey="rate" position="right" formatter={(val: any) => `${val}%`} fontSize={10} />
                                    </Bar>
                                </BarChart>
                             </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                 {/* 9. Teacher Impact */}
                 <Card className="col-span-1 md:col-span-1 lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Top Teacher Impact</CardTitle>
                        <CardDescription>Highest Class Attendance</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.teacher_impact} layout="vertical" margin={{ left: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.2} />
                                    <XAxis type="number" domain={[0, 100]} hide />
                                    <YAxis dataKey="teacher" type="category" width={80} tickLine={false} axisLine={false} fontSize={12} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="rate" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20}>
                                        <LabelList dataKey="rate" position="right" formatter={(val: any) => `${val}%`} fontSize={10} />
                                    </Bar>
                                </BarChart>
                             </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                
                {/* 2. Hourly Distribution */}
                 <Card className="col-span-1 md:col-span-3 lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Peak Attendance Hours</CardTitle>
                        <CardDescription>Session Counts by Hour</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[200px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.hourly_dist}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <XAxis dataKey="hour" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="sessions" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* 11. Attendance vs Performance (Mock Data) */}
                <Card className="col-span-1 md:col-span-2">
                    <CardHeader>
                        <CardTitle>Attendance vs Performance</CardTitle>
                        <CardDescription>Correlation Analysis (Sample Data)</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                    <XAxis type="number" dataKey="attendance" name="Attendance" unit="%" domain={[50, 100]} stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis type="number" dataKey="gpa" name="GPA" unit="" domain={[0, 4]} stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ borderRadius: '8px' }} />
                                    <Scatter name="Students" data={data.attendance_vs_performance} fill="hsl(var(--primary))" />
                                </ScatterChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* 12. Forecast (Mock Data) */}
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>Attendance Forecast</CardTitle>
                        <CardDescription>Projected Trends (Next 4 Weeks)</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart data={data.attendance_forecast}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <XAxis dataKey="week" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis domain={[60, 100]} stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="actual" fill="hsl(var(--primary))" fillOpacity={0.2} stroke="hsl(var(--primary))" strokeWidth={2} />
                                    <Line type="monotone" dataKey="projected" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" strokeWidth={2} dot={false} />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* 13. User Distribution (Radial Grid) */}
                <Card className="flex flex-col">
                    <CardHeader className="items-center pb-0">
                        <CardTitle>User Distribution</CardTitle>
                        <CardDescription>Registered Accounts</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 pb-0">
                        <ChartContainer
                        config={chartConfig}
                        className="mx-auto aspect-square max-h-[250px]"
                        >
                        <RadialBarChart data={chartData} innerRadius={30} outerRadius={100}>
                            <ChartTooltip
                            cursor={false}
                            content={<ChartTooltipContent hideLabel nameKey="name" />}
                            />
                            <PolarGrid gridType="circle" />
                            <RadialBar dataKey="value" />
                        </RadialBarChart>
                        </ChartContainer>
                    </CardContent>
                    <div className="flex-col gap-2 text-sm text-center pb-4">
                        <div className="flex items-center justify-center gap-2 leading-none font-medium">
                        Synced with backend <TrendingUp className="h-4 w-4" />
                        </div>
                        <div className="text-muted-foreground leading-none mt-1">
                        Showing active users by role
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}
