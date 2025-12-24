"use client"

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, PieChart, Pie, Label, LineChart, Line, YAxis, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { TrendingUp, Users, BookOpen, FileText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface TeacherDashboardStats {
    total_classes: number;
    todays_attendance: number;
    total_students: number;
    reports_pending: number;
    weekly_data: { name: string; present: number; absent: number }[];
    pie_data: { name: string; value: number; fill: string }[];
    engagement_data: { session: string; engagement: number }[];
    punctuality_data: { class: string; onTime: number; late: number }[];
}

const weeklyChartConfig = {
  present: {
    label: "Present",
    color: "hsl(var(--primary))",
  },
  absent: {
    label: "Absent",
    color: "hsl(var(--destructive))",
  },
} satisfies ChartConfig;

const pieChartConfig = {
  visitors: {
    label: "Students",
  },
  Present: {
    label: "Present",
    color: "hsl(var(--primary))",
  },
  Absent: {
    label: "Absent",
    color: "hsl(var(--destructive))",
  },
  Late: {
    label: "Late",
    color: "hsl(var(--chart-4))", 
  },
} satisfies ChartConfig;

export default function TeacherDashboard() {
    const [stats, setStats] = useState<TeacherDashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get("/teachers/me/dashboard");
                setStats(res.data);
            } catch (error) {
                console.error("Failed to fetch dashboard stats", error);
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
                   <Skeleton className="h-[300px] rounded-xl" />
                   <Skeleton className="h-[300px] rounded-xl" />
                </div>
           </div>
        );
    }

    if (!stats) return <div className="text-red-500">Failed to load dashboard data.</div>;

    const pieDataWithColors = stats.pie_data.map(item => ({
        ...item,
        fill: item.name === "Present" ? "hsl(var(--primary))" : item.name === "Absent" ? "hsl(var(--destructive))" : "hsl(var(--chart-4))"
    }));

    return (
        <div className="space-y-6">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Teacher Dashboard</h2>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Classes" value={stats.total_classes.toString()} icon={<BookOpen className="h-4 w-4 text-primary" />} />
                <StatCard title="Today's Attendance" value={`${stats.todays_attendance}%`} trend="Average" icon={<TrendingUp className="h-4 w-4 text-primary" />} />
                <StatCard title="Total Students" value={stats.total_students.toString()} icon={<Users className="h-4 w-4 text-primary" />} />
                <StatCard title="Reports Pending" value={stats.reports_pending.toString()} icon={<FileText className="h-4 w-4 text-primary" />} />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle>Attendance History (Last 7 Days)</CardTitle>
                        <CardDescription>Weekly overview of student attendance.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={weeklyChartConfig}>
                            <BarChart accessibilityLayer data={stats.weekly_data}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="name"
                                    tickLine={false}
                                    tickMargin={10}
                                    axisLine={false}
                                />
                                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                <Legend />
                                <Bar
                                    dataKey="present"
                                    stackId="a"
                                    fill="hsl(var(--primary))" 
                                    radius={[0, 0, 4, 4]}
                                    name="Present"
                                />
                                <Bar
                                    dataKey="absent"
                                    stackId="a"
                                    fill="hsl(var(--destructive))"
                                    radius={[4, 4, 0, 0]}
                                    name="Absent"
                                />
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>

                <Card className="col-span-3 flex flex-col">
                    <CardHeader className="items-center pb-0">
                        <CardTitle>Overall Status</CardTitle>
                        <CardDescription>Attendance distribution summary</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 pb-0">
                         <ChartContainer
                            config={pieChartConfig}
                            className="mx-auto aspect-square max-h-[250px]"
                         >
                            <PieChart>
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent hideLabel />}
                                />
                                <Pie
                                    data={pieDataWithColors}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={60}
                                    strokeWidth={5}
                                >
                                    <Label
                                        content={({ viewBox }) => {
                                            if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                                                return (
                                                    <text
                                                        x={viewBox.cx}
                                                        y={viewBox.cy}
                                                        textAnchor="middle"
                                                        dominantBaseline="middle"
                                                    >
                                                        <tspan
                                                            x={viewBox.cx}
                                                            y={viewBox.cy}
                                                            className="fill-foreground text-3xl font-bold"
                                                        >
                                                            {stats.total_students.toLocaleString()}
                                                        </tspan>
                                                        <tspan
                                                            x={viewBox.cx}
                                                            y={(viewBox.cy || 0) + 24}
                                                            className="fill-muted-foreground text-xs"
                                                        >
                                                            Students
                                                        </tspan>
                                                    </text>
                                                )
                                            }
                                        }}
                                    />
                                </Pie>
                            </PieChart>
                         </ChartContainer>
                    </CardContent>
                    <CardFooter className="flex-col gap-2 text-sm">
                         <div className="flex items-center gap-2 leading-none font-medium">
                            Monitoring {stats.total_classes} classes <TrendingUp className="h-4 w-4" />
                        </div>
                    </CardFooter>
                </Card>
            </div>

            {/* New Row: Engagement & Punctuality */}
             <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Class Engagement Trend</CardTitle>
                        <CardDescription>Average attention score per session</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={stats.engagement_data}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} vertical={false} />
                                    <XAxis dataKey="session" axisLine={false} tickLine={false} />
                                    <YAxis axisLine={false} tickLine={false} />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="engagement" stroke="hsl(var(--chart-3))" strokeWidth={3} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle>Punctuality by Class</CardTitle>
                        <CardDescription>On-time vs Late arrivals</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.punctuality_data} layout="vertical" barSize={30}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.3} />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="class" type="category" axisLine={false} tickLine={false} width={50} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Legend />
                                    <Bar dataKey="onTime" name="On Time" fill="hsl(var(--primary))" stackId="a" radius={[0,0,0,4]} />
                                    <Bar dataKey="late" name="Late" fill="hsl(var(--chart-4))" stackId="a" radius={[0,4,4,0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
             </div>
        </div>
    )
}

function StatCard({ title, value, trend, icon }: { title: string, value: string, trend?: string, icon?: React.ReactNode }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                {trend && <p className="text-xs text-muted-foreground">{trend}</p>}
            </CardContent>
        </Card>
    )
}
