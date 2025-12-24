
```mermaid
graph TD
    subgraph Client ["Frontend (Client Side)"]
        Browser[Web Browser]
        ReactApp[React 18 Application (Vite)]
        Browser --> ReactApp
        
        subgraph ReactComponents [React Components]
            Auth[Auth Module (JWT)]
            Dashboards[Dashboards: Student/Teacher/Admin]
            AttView[Real-time Attendance View]
        end
        ReactApp --> ReactComponents
        Axios[Axios HTTP Client]
        ReactComponents --> Axios
    end

    subgraph Backend ["Backend API Server (FastAPI)"]
        API_Gateway[API Router / Endpoints]
        Security[Security & JWT Auth]
        FaceService[Face Recognition Service (dlib/numpy)]
        Logic[Business Logic & Attendance Rules]
        
        API_Gateway --> Security
        Security --> Logic
        Logic --> FaceService
    end

    subgraph DataInfra ["Data & Infrastructure"]
        DB[(Database: MySQL/SQLite)]
        Redis[Redis Message Broker]
        Celery[Celery Workers]
        
        subgraph AsyncTasks [Background Tasks]
            NotifTask[Notification Service]
            AutoClose[Session Auto-Close]
        end
        
        Celery --> NotifTask
        Celery --> AutoClose
    end
    
    subgraph External [External Services]
        EmailSMS[Email / SMS Gateway]
    end

    %% Connections
    Axios -- "HTTP Requests (JSON)" --> API_Gateway
    Logic -- "Read/Write" --> DB
    FaceService -- "Fetch Encodings" --> DB
    Logic -- "Enqueue Tasks" --> Redis
    Redis -- "Process Jobs" --> Celery
    NotifTask -- "Send Alerts" --> EmailSMS

    %% Styling
    classDef frontend fill:#e1f5fe,stroke:#01579b,stroke-width:2px;
    classDef backend fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px;
    classDef database fill:#fff3e0,stroke:#ef6c00,stroke-width:2px;
    classDef external fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px;

    class Client,Browser,ReactApp,ReactComponents,Auth,Dashboards,AttView,Axios frontend;
    class Backend,API_Gateway,Security,FaceService,Logic backend;
    class DataInfra,DB,Redis,Celery,AsyncTasks,NotifTask,AutoClose database;
    class External,EmailSMS external;
```
