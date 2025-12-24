import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, BookOpen, Clock, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ClassInfo {
    id: number;
    course_name: string;
    course_code: string;
    schedule_info: string;
    teacher_name: string;
}

export default function StudentClasses() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        try {
            const res = await api.get("/students/me/classes");
            setClasses(res.data);
        } catch (error) {
            console.error("Failed to fetch classes:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">My Classes</h2>
                    <p className="text-muted-foreground mt-1">Manage and view your enrolled courses</p>
                </div>
             </div>
             
             {classes.length === 0 ? (
                <Card className="border-dashed border-2">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="p-4 rounded-full bg-blue-50 dark:bg-blue-900/20 mb-4">
                            <BookOpen size={32} className="text-blue-500" />
                        </div>
                        <h3 className="text-lg font-medium">No Classes Enrolled</h3>
                        <p className="text-sm text-balance text-muted-foreground max-w-sm mt-2">
                            You haven't been enrolled in any classes yet. Contact your teacher or administrator.
                        </p>
                    </CardContent>
                </Card>
             ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {classes.map((cls) => (
                        <Card key={cls.id} className="overflow-hidden hover:shadow-lg transition-all duration-300 border-t-4 border-t-blue-500 group">
                            <CardHeader className="bg-muted/30 pb-4">
                                <div className="flex justify-between items-start">
                                    <div className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded text-xs font-bold font-mono tracking-wider">
                                        {cls.course_code}
                                    </div>
                                </div>
                                <CardTitle className="mt-2 text-xl group-hover:text-blue-600 transition-colors">
                                    {cls.course_name}
                                </CardTitle>
                                <CardDescription className="flex items-center gap-2 mt-1">
                                    <User size={14} />
                                    {cls.teacher_name}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="pt-4">
                                <div className="space-y-3">
                                    <div className="flex items-center text-sm text-muted-foreground bg-muted/50 p-2 rounded-md">
                                        <Clock size={16} className="mr-2 text-blue-500" />
                                        <span>{cls.schedule_info || "No schedule info"}</span>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {/* Placeholders for future stats like attendance % */}
                                        <Badge variant="outline" className="bg-green-50 text-green-700 hover:bg-green-100 border-green-200">
                                            Active
                                        </Badge>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
             )}
        </div>
    )
}
