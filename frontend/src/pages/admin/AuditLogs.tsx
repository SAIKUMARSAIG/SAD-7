import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
    Search, 
    Filter, 
    Download, 
    ShieldAlert, 
    UserPlus, 
    Trash2, 
    Settings, 
    Key,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Loader2
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

// Data Type
interface AuditLog {
    id: number;
    action: string;
    actor_name: string;
    actor_role: string;
    target: string;
    timestamp: string;
    status: string;
    details: any;
}

export default function AuditLogs() {
    const [searchQuery, setSearchQuery] = useState("");
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch logs from API
    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const response = await api.get("/admins/audit-logs");
                setLogs(response.data);
            } catch (err) {
                console.error("Failed to fetch audit logs", err);
                setError("Failed to load audit logs");
            } finally {
                setLoading(false);
            }
        };

        fetchLogs();
    }, []);

    // Filter logic
    const filteredLogs = logs.filter(log => 
        log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.actor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (typeof log.target === 'string' && log.target.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const getActionIcon = (action: string) => {
        if (action.includes("Login")) return <Key size={16} className="text-blue-500" />;
        if (action.includes("Create")) return <UserPlus size={16} className="text-green-500" />;
        if (action.includes("Delete")) return <Trash2 size={16} className="text-red-500" />;
        if (action.includes("Settings")) return <Settings size={16} className="text-gray-500" />;
        if (action.includes("Backup")) return <ShieldAlert size={16} className="text-purple-500" />;
        return <ShieldAlert size={16} className="text-gray-500" />;
    };

    const getStatusBadge = (status: string) => {
        switch(status) {
            case "Success":
                return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 gap-1"><CheckCircle2 size={12}/> Success</Badge>;
            case "Failed":
                return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 gap-1"><XCircle size={12}/> Failed</Badge>;
            case "Warning":
                return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 gap-1"><AlertTriangle size={12}/> Warning</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex h-[50vh] items-center justify-center text-red-500">
                {error}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">System Audit Logs</h2>
                    <p className="text-muted-foreground mt-1">Track system activities, security events, and administrative actions.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm">
                        <Download className="mr-2 h-4 w-4" />
                        Export
                    </Button>
                </div>
            </div>

            <Card className="border-t-4 border-t-yellow-500 shadow-md">
                <CardHeader className="pb-3">
                    <div className="flex flex-col md:flex-row justify-between gap-4">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search logs by action, actor, or details..."
                                className="pl-9"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="flex gap-2">
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm">
                                        <Filter className="mr-2 h-4 w-4" />
                                        Filter Status
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem>Show All</DropdownMenuItem>
                                    <DropdownMenuItem>Success Only</DropdownMenuItem>
                                    <DropdownMenuItem>Failed Only</DropdownMenuItem>
                                    <DropdownMenuItem>Warnings Only</DropdownMenuItem>
                                </DropdownMenuContent>
                             </DropdownMenu>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[180px]">Timestamp</TableHead>
                                    <TableHead>Action</TableHead>
                                    <TableHead>Actor</TableHead>
                                    <TableHead>Details</TableHead>
                                    <TableHead className="text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredLogs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            No audit logs found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell className="font-mono text-xs text-muted-foreground">
                                                {formatDate(log.timestamp)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {getActionIcon(log.action)}
                                                    <span className="font-medium">{log.action}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-medium">{log.actor_name}</span>
                                                    <span className="text-[10px] text-muted-foreground uppercase">{log.actor_role}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="max-w-[300px] truncate text-muted-foreground" title={typeof log.details === 'object' ? JSON.stringify(log.details) : log.target}>
                                                {String(log.target)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {getStatusBadge(log.status)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <div>Showing {filteredLogs.length} entries</div>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" disabled>Previous</Button>
                            <Button variant="outline" size="sm" disabled>Next</Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
