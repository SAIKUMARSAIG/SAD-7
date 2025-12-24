"use client"

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { 
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    BarChart, Bar, PieChart, Pie, Cell, Legend, 
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, LabelList,
    ScatterChart, Scatter, ZAxis
} from "recharts";

interface TeacherAnalyticsData {
    daily_trend: { date: string; present: number; absent: number; late: number }[];
    class_performance: { class_name: string; rate: number }[];
    status_data: { name: string; value: number }[];
    dow_stats: { day: string; rate: number }[];
    weekly_overview: { week: string; rate: number }[];
    student_risk_list: { student_name: string; roll_number: string; course_name: string; attendance_rate: number; missed_classes: number }[];
    attendance_distribution: { range: string; count: number }[];
    student_performance_scatter: { student_name: string; course_name: string; attendance_rate: number; punctuality_rate: number }[];
}

export default function AdminTeacherAnalytics() {
    const { teacherId } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState<TeacherAnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await api.get(`/teachers/${teacherId}/analytics`);
                setData(res.data);
            } catch (error) {
                console.error("Failed to fetch analytics", error);
            } finally {
                setLoading(false);
            }
        };
        if (teacherId) {
            fetchData();
        }
    }, [teacherId]);

    if (loading) {
        return (
            <div className="space-y-6 container mx-auto p-4 md:p-6">
                 <div className="h-8 w-48 animate-pulse bg-muted rounded-md" />
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="h-[300px] w-full rounded-xl" />
                    ))}
                 </div>
            </div>
        );
    }

    if (!data) return <div className="text-red-500 p-6">Failed to load analytics.</div>;

    const hasDailyData = data.daily_trend.some(d => d.present > 0 || d.absent > 0);
    const hasWeeklyData = data.weekly_overview.some(d => d.rate > 0);
    const hasClassData = data.class_performance.length > 0;
    const hasStatusData = data.status_data.some(d => d.value > 0);

    return (
        <div className="space-y-6 animate-in fade-in-50 duration-500 pb-10 container mx-auto p-4 md:p-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate("/admin/teachers")}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-green-600 to-teal-500 bg-clip-text text-transparent">Teacher Analytics</h1>
                    <p className="text-muted-foreground mt-1">Deep dive into faculty performance.</p>
                </div>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                
                {/* 1. Daily Trend */}
                {hasDailyData && (
                <Card className="col-span-1 md:col-span-2">
                    <CardHeader>
                        <CardTitle>Daily Attendance Trend</CardTitle>
                        <CardDescription>Present vs Absent (Last 14 Days)</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data.daily_trend}>
                                    <defs>
                                        <linearGradient id="colorPresentT" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                        </linearGradient>
                                        <linearGradient id="colorAbsentT" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="date" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}/>
                                    <Area type="monotone" dataKey="present" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorPresentT)" stackId="1"/>
                                    <Area type="monotone" dataKey="late" stroke="hsl(var(--chart-3))" fillOpacity={1} fill="hsl(var(--chart-3))" stackId="1" />
                                    <Area type="monotone" dataKey="absent" stroke="hsl(var(--destructive))" fillOpacity={1} fill="url(#colorAbsentT)" stackId="1" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                )}

                {/* 2. Status Breakdown */}
                {hasStatusData && (
                <Card>
                    <CardHeader>
                        <CardTitle>Overall Status</CardTitle>
                        <CardDescription>All Classes Aggregate</CardDescription>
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
                                    <Legend verticalAlign="bottom" height={36} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                )}

                {/* 3. Class Performance */}
                {hasClassData && (
                <Card className="col-span-1 md:col-span-1">
                    <CardHeader>
                        <CardTitle>Class Performance</CardTitle>
                        <CardDescription>Attendance Rate by Class</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.class_performance} layout="vertical" margin={{ left: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} opacity={0.2} />
                                    <XAxis type="number" domain={[0, 100]} hide />
                                    <YAxis dataKey="class_name" type="category" width={60} tickLine={false} axisLine={false} fontSize={12} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="rate" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20}>
                                        <LabelList dataKey="rate" position="right" formatter={(val: any) => `${val}%`} fontSize={10} />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                )}

                {/* 4. Weekly Overview */}
                {hasWeeklyData && (
                <Card className="col-span-1 md:col-span-2">
                    <CardHeader>
                        <CardTitle>Weekly Overview</CardTitle>
                        <CardDescription>Attendance Rate (Last 8 Weeks)</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.weekly_overview}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                                    <XAxis dataKey="week" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                                    <Tooltip cursor={{fill: 'var(--muted)'}} />
                                    <Bar dataKey="rate" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
                )}

                 {/* 5. Day of Week Analysis */}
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

                 {/* 6. At Risk Students List */}
                 {data.student_risk_list && data.student_risk_list.length > 0 && (
                 <Card className="col-span-1 md:col-span-2 lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-destructive">Students At Risk</CardTitle>
                        <CardDescription>Attendance below 75%</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-y-auto max-h-[250px] custom-scrollbar">
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-2">Name</th>
                                        <th className="px-4 py-2">Subject</th>
                                        <th className="px-4 py-2">Rate</th>
                                        <th className="px-4 py-2 text-right">Missed</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.student_risk_list.map((stu, i) => (
                                        <tr key={i} className="border-b hover:bg-muted/50 transition-colors">
                                            <td className="px-4 py-3 font-medium">
                                                <div>{stu.student_name}</div>
                                                <div className="text-xs text-muted-foreground">{stu.roll_number}</div>
                                            </td>
                                            <td className="px-4 py-3 font-medium text-xs font-mono bg-muted/20 rounded p-1">{stu.course_name}</td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2 py-1 rounded-full text-xs font-bold ${stu.attendance_rate < 50 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'}`}>
                                                    {stu.attendance_rate}%
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right text-destructive font-bold">{stu.missed_classes}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
                )}
            </div>

            {/* Advanced Analysis Section */}
            {(data.attendance_distribution || data.student_performance_scatter) && (
                <div className="mt-10 animate-in fade-in-50 duration-700 slide-in-from-bottom-4">
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent flex items-center gap-2">
                             Advanced Analysis & Prediction
                        </h2>
                        <p className="text-muted-foreground mt-1">
                            Behavioral insights and distribution metrics.
                        </p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        
                        {/* 7. Attendance Distribution Histogram */}
                        {data.attendance_distribution && (
                            <Card className="hover:shadow-lg transition-shadow duration-300 border-indigo-100 dark:border-indigo-900/30">
                                <CardHeader>
                                    <CardTitle>Attendance Distribution</CardTitle>
                                    <CardDescription>Student count by attendance range</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-[300px] w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={data.attendance_distribution} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                                                <XAxis dataKey="range" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                                                <Tooltip 
                                                    cursor={{fill: 'var(--muted)', opacity: 0.2}}
                                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                                />
                                                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}>
                                                    {data.attendance_distribution.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={
                                                            entry.range === '0-50%' ? '#ef4444' :
                                                            entry.range === '50-75%' ? '#f97316' :
                                                            entry.range === '75-90%' ? '#eab308' :
                                                            '#22c55e'
                                                        } />
                                                    ))}
                                                    <LabelList dataKey="count" position="top" fill="#888888" fontSize={12} />
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="mt-4 flex justify-center gap-4 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-red-500"></div> Critical</div>
                                        <div className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-orange-500"></div> Risk</div>
                                        <div className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-yellow-500"></div> Warning</div>
                                        <div className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-green-500"></div> Good</div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* 8. Performance Scatter Plot */}
                        {data.student_performance_scatter && (
                            <Card className="hover:shadow-lg transition-shadow duration-300 border-indigo-100 dark:border-indigo-900/30">
                                <CardHeader>
                                    <CardTitle>Performance Correlation</CardTitle>
                                    <CardDescription>Attendance vs Punctuality Analysis</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-[300px] w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                                <XAxis type="number" dataKey="attendance_rate" name="Attendance" unit="%" domain={[0, 100]} stroke="#888888" fontSize={12} tickLine={false} axisLine={false} label={{ value: 'Attendance %', position: 'insideBottom', offset: -10, fill: '#888888', fontSize: 10 }} />
                                                <YAxis type="number" dataKey="punctuality_rate" name="Punctuality" unit="%" domain={[0, 100]} stroke="#888888" fontSize={12} tickLine={false} axisLine={false} label={{ value: 'Punctuality (On-Time) %', angle: -90, position: 'insideLeft', fill: '#888888', fontSize: 10 }} />
                                                <ZAxis type="category" dataKey="student_name" name="Student" />
                                                <Tooltip 
                                                    cursor={{ strokeDasharray: '3 3' }}
                                                    content={({ active, payload }) => {
                                                        if (active && payload && payload.length) {
                                                            const data = payload[0].payload;
                                                            return (
                                                                <div className="bg-background border rounded-lg p-3 shadow-lg text-xs">
                                                                    <p className="font-semibold mb-1">{data.student_name}</p>
                                                                    <p className="text-muted-foreground mb-1">{data.course_name}</p>
                                                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2">
                                                                        <span className="text-muted-foreground">Attendance:</span>
                                                                        <span className={`font-mono font-bold ${data.attendance_rate < 75 ? 'text-red-500' : 'text-green-500'}`}>{data.attendance_rate}%</span>
                                                                        <span className="text-muted-foreground">Punctuality:</span>
                                                                        <span className="font-mono">{data.punctuality_rate}%</span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    }}
                                                />
                                                <Scatter name="Students" data={data.student_performance_scatter} fill="hsl(var(--primary))">
                                                    {data.student_performance_scatter.map((entry, index) => (
                                                         <Cell key={`cell-${index}`} fill={
                                                            entry.attendance_rate < 50 ? '#ef4444' : 
                                                            entry.attendance_rate < 75 ? '#f97316' : 
                                                            entry.punctuality_rate < 50 ? '#eab308' : '#3b82f6'
                                                         } fillOpacity={0.6} />
                                                    ))}
                                                </Scatter>
                                            </ScatterChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="mt-4 text-center text-xs text-muted-foreground">
                                        Each dot represents a student in a specific course.
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                        
                    </div>
                </div>
            )}
        </div>
    );
}
