import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";
import { 
    Users, 
    ShieldCheck, 
    ArrowRight,
    Camera,
    BarChart3,
    Smartphone,
    Globe
} from "lucide-react";

export default function IndexPage() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
            {/* Header / Navbar */}
            {/* Header / Navbar */}
            <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">
                        <div className="flex-shrink-0 flex items-center gap-2 cursor-pointer group" onClick={() => navigate("/")}>
                             <img src="/logo.svg" alt="SmartAttend Logo" className="h-10 w-10 shadow-sm group-hover:scale-105 transition-transform" />
                             <span className="font-bold text-lg md:text-2xl tracking-tight text-foreground">Smart<span className="text-primary">Attend</span></span>
                        </div>
                        <div className="flex items-center gap-2 md:gap-6">
                            <div className="hidden md:flex gap-6 text-sm font-medium text-muted-foreground">
                                <a href="#features" className="hover:text-primary transition-colors">Features</a>
                                <a href="#privacy" className="hover:text-primary transition-colors">Privacy</a>
                                <a href="#contact" className="hover:text-primary transition-colors">Contact</a>
                            </div>
                            <ModeToggle />
                            <Button className="rounded-full px-4 md:px-6 h-9 md:h-10 text-sm transition-all shadow-md hover:shadow-lg" onClick={() => navigate("/login")}>
                                Sign In
                            </Button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <main className="flex-1">
                <div className="relative overflow-hidden pt-12 pb-24 md:pt-32 md:pb-32">
                    {/* Background Blobs */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full z-0 pointer-events-none">
                        <div className="absolute top-20 right-0 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-primary/10 rounded-full blur-3xl opacity-60 mix-blend-multiply animate-pulse" style={{animationDuration: '8s'}} />
                        <div className="absolute top-40 -left-20 w-[350px] md:w-[600px] h-[350px] md:h-[600px] bg-purple-500/10 rounded-full blur-3xl opacity-60 mix-blend-multiply animate-pulse" style={{animationDuration: '10s'}} />
                    </div>

                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                        <div className="text-center max-w-4xl mx-auto space-y-6 md:space-y-8">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] md:text-xs font-semibold uppercase tracking-wide border border-primary/20">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                                </span>
                                Next Gen AI Attendance system
                            </div>
                            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight text-foreground leading-[1.1]">
                                Effortless Attendance via <br className="hidden md:block" />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">Face Recognition</span>
                            </h1>
                            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed px-4">
                                Automate your classroom roll calls with high-precision AI. Secure, fast, and completely touchless. 
                                Designed for modern universities.
                            </p>
                            <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4 px-8 sm:px-0">
                                <Button size="lg" className="rounded-full px-8 h-12 text-base shadow-xl shadow-primary/20 bg-primary hover:bg-primary/90 transition-transform hover:-translate-y-1 block w-full sm:w-auto" onClick={() => navigate("/login/admin")}>
                                    Get Started as Admin
                                    <ArrowRight className="ml-2 inline-block" size={18} />
                                </Button>
                                <Button size="lg" variant="outline" className="rounded-full px-8 h-12 text-base bg-background hover:bg-accent transition-transform hover:-translate-y-1 block" onClick={() => navigate("/login/teacher")}>
                                    Join as Teacher
                                </Button>
                                <Button size="lg" variant="secondary" className="rounded-full px-8 h-12 text-base transition-transform hover:-translate-y-1 block" onClick={() => navigate("/login/student")}>
                                    Student Portal
                                </Button>
                            </div>
                        </div>

                        {/* Interactive Demo Mockup */}
                        <div className="mt-20 relative max-w-5xl mx-auto">
                             <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent rounded-3xl -m-4 blur-xl" />
                             <div className="relative bg-card rounded-2xl shadow-2xl border border-border overflow-hidden">
                                 <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/50">
                                     <div className="flex gap-1.5">
                                         <div className="w-3 h-3 rounded-full bg-red-400" />
                                         <div className="w-3 h-3 rounded-full bg-yellow-400" />
                                         <div className="w-3 h-3 rounded-full bg-green-400" />
                                     </div>
                                     <div className="flex-1 text-center text-xs text-muted-foreground font-mono">app.smartattend.com</div>
                                 </div>
                                 <div className="p-2 md:p-8 bg-muted/30">
                                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                         <div className="md:col-span-2 space-y-4">
                                             <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                                                 <div className="flex justify-between items-start mb-4">
                                                     <div>
                                                         <h3 className="font-semibold text-lg text-foreground">CS101 - Intro to CS</h3>
                                                         <p className="text-sm text-muted-foreground">Live Session • 42 Students</p>
                                                     </div>
                                                     <div className="bg-green-100 dark:bg-green-900/30 text-green-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                                                         <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                                         ACTIVE
                                                     </div>
                                                 </div>
                                                 <div className="flex gap-2 mb-4">
                                                     {[1,2,3,4,5].map(i => (
                                                         <div key={i} className={`h-10 w-10 rounded-full border-2 border-background shadow-sm bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground ${i===5 ? 'bg-primary/20 text-primary' : ''}`}>
                                                             {i===5 ? '+30' : ''}
                                                         </div>
                                                     ))}
                                                 </div>
                                                 <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                                     <div className="h-full bg-primary w-[75%]" />
                                                 </div>
                                                 <div className="mt-2 text-xs text-muted-foreground text-right">75% Present</div>
                                             </div>
                                             <div className="grid grid-cols-2 gap-4">
                                                 <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                                                     <div className="text-muted-foreground text-xs font-medium uppercase mb-1">Total Classes</div>
                                                     <div className="text-2xl font-bold text-foreground">24</div>
                                                 </div>
                                                 <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                                                     <div className="text-muted-foreground text-xs font-medium uppercase mb-1">Avg. Attendance</div>
                                                     <div className="text-2xl font-bold text-green-600">92%</div>
                                                 </div>
                                             </div>
                                         </div>
                                         <div className="bg-gradient-to-br from-primary to-primary/80 rounded-xl p-6 text-primary-foreground flex flex-col justify-between shadow-lg">
                                             <div>
                                                 <Camera className="mb-4 opacity-80" size={32} />
                                                 <h3 className="font-bold text-xl mb-1">Start New Session</h3>
                                                 <p className="text-primary-foreground/90 text-sm opacity-90">Activate camera to verify students instantly.</p>
                                             </div>
                                             <Button variant="secondary" className="w-full bg-background/10 text-primary-foreground hover:bg-background/20 border-none mt-4">Launch</Button>
                                         </div>
                                     </div>
                                 </div>
                             </div>
                        </div>
                    </div>
                </div>

                {/* Stats Section */}
                <div className="border-y border-border bg-card">
                     <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                         <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                             {[
                                 { label: "Active Users", value: "2,000+" },
                                 { label: "Attendance Accuracy", value: "99.9%" },
                                 { label: "Faces Processed", value: "50k+" },
                                 { label: "Universities", value: "10+" }
                             ].map((stat, i) => (
                                 <div key={i}>
                                     <div className="text-3xl font-bold text-foreground mb-1">{stat.value}</div>
                                     <div className="text-sm text-muted-foreground font-medium uppercase tracking-wide">{stat.label}</div>
                                 </div>
                             ))}
                         </div>
                     </div>
                </div>

                {/* Workflow Section */}
                <div className="py-24 bg-muted/30">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                         <div className="text-center mb-16">
                            <span className="text-primary font-semibold tracking-wide uppercase text-sm">Workflow</span>
                            <h2 className="mt-2 text-3xl font-bold text-foreground">How it Works</h2>
                            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
                                A simple three-step process to modernize your classroom attendance.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
                             {/* Connector Line (Desktop) */}
                             <div className="hidden md:block absolute top-12 left-0 w-full h-0.5 bg-border -z-10" />

                             {[
                                 { 
                                     num: "01", 
                                     title: "Enroll Students", 
                                     desc: "Teachers upload student photos securely. The system generates unique 128-D face encodings instantly.",
                                     color: "border-primary text-primary" 
                                 },
                                 { 
                                     num: "02", 
                                     title: "Start Session", 
                                     desc: "Select a class and activate the camera. The system scans the live feed for enrolled faces.",
                                     color: "border-purple-500 text-purple-600" 
                                 },
                                 { 
                                     num: "03", 
                                     title: "Auto-Marking", 
                                     desc: "Attendance is marked automatically. Dashboards update in real-time with detailed analytics.",
                                     color: "border-green-500 text-green-600" 
                                 }
                             ].map((step, i) => (
                                 <div key={i} className="relative bg-card p-8 rounded-2xl shadow-lg border border-border text-center">
                                     <div className={`w-12 h-12 bg-background rounded-full border-4 ${step.color} flex items-center justify-center text-lg font-bold mx-auto mb-6 relative z-10`}>
                                         {step.num}
                                     </div>
                                     <h3 className="text-xl font-bold mb-3 text-foreground">{step.title}</h3>
                                     <p className="text-muted-foreground leading-relaxed text-sm">
                                         {step.desc}
                                     </p>
                                 </div>
                             ))}
                        </div>
                    </div>
                </div>

                {/* Features Grid */}
                <div id="features" className="py-24 bg-background">
                     <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="mb-16">
                            <h2 className="text-3xl font-bold text-foreground mb-6">Packed with Features</h2>
                            <div className="w-20 h-1.5 bg-primary rounded-full" />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                            {[
                                {
                                    icon: ShieldCheck, 
                                    title: "Role Separation", 
                                    desc: "Strict governance with clear Admin oversight and dedicated Teacher controls.",
                                    color: "bg-primary/5 text-primary"
                                },
                                {
                                    icon: Camera, 
                                    title: "Face AI", 
                                    desc: "99% accurate face recognition powered by advanced ML models.",
                                    color: "bg-primary/5 text-primary"
                                },
                                {
                                    icon: BarChart3, 
                                    title: "Live Analytics", 
                                    desc: "Real-time dashboards for spotting attendance trends instantly.",
                                    color: "bg-primary/5 text-primary"
                                },
                                {
                                    icon: Users, 
                                    title: "Student Management", 
                                    desc: "Easy centralized directory for all student data.",
                                    color: "bg-primary/5 text-primary"
                                },
                                {
                                    icon: Smartphone, 
                                    title: "Mobile Ready", 
                                    desc: "Fully responsive design for tablets and phones.",
                                    color: "bg-primary/5 text-primary"
                                },
                                {
                                    icon: Globe, 
                                    title: "Cloud Native", 
                                    desc: "Scalable architecture ready for any infrastructure.",
                                    color: "bg-primary/5 text-primary"
                                }
                            ].map((feature, i) => (
                                <div key={i} className="flex gap-4 items-start group hover:bg-muted/50 p-4 rounded-xl transition-colors -mx-4">
                                    <div className={`shrink-0 w-12 h-12 rounded-lg flex items-center justify-center ${feature.color}`}>
                                        <feature.icon size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">{feature.title}</h3>
                                        <p className="text-muted-foreground leading-relaxed text-sm">
                                            {feature.desc}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                     </div>
                </div>

                {/* CTA */}
                <div className="bg-primary py-16 md:py-20 relative overflow-hidden">
                    <div className="absolute inset-0 bg-pattern opacity-10" />
                    <div className="max-w-4xl mx-auto text-center px-4 relative z-10">
                        <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-6">Ready to modernize your campus?</h2>
                        <p className="text-primary-foreground/90 text-lg mb-8 max-w-2xl mx-auto">
                            Join hundreds of forward-thinking institutions using SmartAttend to save time and improve student outcomes.
                        </p>
                        <Button size="lg" variant="secondary" className="h-14 px-8 text-lg font-semibold shadow-xl" onClick={() => navigate("/login")}>
                             Get Started Now
                        </Button>
                    </div>
                </div>
            </main>

            {/* Footer */}
             <footer className="bg-muted/30 border-t border-border py-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="col-span-1 md:col-span-2">
                        <div className="flex items-center gap-2 mb-4">
                             <img src="/logo.svg" alt="Logo" className="h-8 w-8" />
                             <span className="font-bold text-lg text-foreground">SmartAttend</span>
                        </div>
                        <p className="text-muted-foreground text-sm max-w-xs leading-relaxed">
                            A capstone project demonstrating secure, scalable, and intelligent attendance management using modern web technologies.
                        </p>
                    </div>
                    <div>
                        <h4 className="font-semibold text-foreground mb-4">Product</h4>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><a href="#" className="hover:text-primary">Features</a></li>
                            <li><a href="#" className="hover:text-primary">Security</a></li>
                            <li><a href="#" className="hover:text-primary">Roadmap</a></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-semibold text-foreground mb-4">Legal</h4>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><a href="#" className="hover:text-primary">Privacy Policy</a></li>
                            <li><a href="#" className="hover:text-primary">Terms of Service</a></li>
                        </ul>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-border text-center text-sm text-muted-foreground">
                    &copy; 2025 SmartAttend System. All rights reserved.
                </div>
            </footer>
        </div>
    )
}
