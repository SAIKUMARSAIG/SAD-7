# Intelligent Smart Attendance System - System Architecture

## 1. System Overview
 This is a production-grade, full-stack Intelligent Smart Attendance System designed for colleges. It utilizes Facial Recognition for automated attendance, provides role-based dashboards, and handles automated notifications for extensive attendance tracking. 

## 2. Technology Stack

### Frontend
- **Framework**: React 18 (Vite)
- **Language**: TypeScript
- **Styling**: Tailwind CSS, shadcn/ui
- **State Management**: React Query (TanStack Query) + Context API for Auth
- **Routing**: React Router v6
- **Visualization**: Recharts
- **HTTP Client**: Axios

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **ORM**: SQLAlchemy (Async)
- **Database**: MySQL 8.0
- **Background Tasks**: Celery with Redis (for notifications and heavy processing)
- **Authentication**: JWT (JSON Web Tokens) with OAuth2PasswordBearer
- **Face Recognition**: `face-recognition` (dlib wrapper) + `numpy`

### DevOps / Infrastructure
- **Containerization**: Docker (planned)
- **Reverse Proxy**: Nginx (planned for production)

## 3. Database Schema (MySQL)

### Tables

#### `roles`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| name | VARCHAR(50) | Unique | admin, teacher, student, guardian |

#### `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| email | VARCHAR(255) | Unique, Index | |
| hashed_password | VARCHAR(255) | | |
| full_name | VARCHAR(100) | | |
| role_id | INT | FK(roles.id) | |
| phone_number | VARCHAR(20) | | |
| created_at | DATETIME | | |
| is_active | BOOLEAN | Default True | |

#### `teachers`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| user_id | INT | FK(users.id), Unique | |
| department | VARCHAR(100) | | |
| designation | VARCHAR(100) | | |

#### `students`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| user_id | INT | FK(users.id), Unique | |
| roll_number | VARCHAR(50) | Unique, Index | |
| department | VARCHAR(100) | | |
| batch_year | INT | | |

#### `guardians`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| user_id | INT | FK(users.id), Unique | |
| student_id | INT | FK(students.id) | Link to student |

#### `classes`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| course_name | VARCHAR(100) | | |
| course_code | VARCHAR(20) | Index | |
| teacher_id | INT | FK(teachers.id) | |
| schedule_info | JSON | | e.g., {"Mon": "10:00", "Wed": "14:00"} |

#### `enrollments`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| student_id | INT | FK(students.id) | |
| class_id | INT | FK(classes.id) | |
| Unique(student_id, class_id) | | | |

#### `attendance_sessions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| class_id | INT | FK(classes.id) | |
| start_time | DATETIME | | |
| end_time | DATETIME | | |
| status | ENUM | 'ACTIVE', 'CLOSED' | |
| latitude | FLOAT | Nullable | Geofencing (opt) |
| longitude | FLOAT | Nullable | |

#### `attendance_records`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| session_id | INT | FK(attendance_sessions.id) | |
| student_id | INT | FK(students.id) | |
| status | ENUM | 'PRESENT', 'LATE', 'ABSENT' | |
| timestamp | DATETIME | | Time of recognition |
| confidence_score | FLOAT | | Face match confidence |
| is_manual_override | BOOLEAN | Default False | |

#### `face_encodings`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| user_id | INT | FK(users.id) | |
| encoding | BLOB/JSON | | 128-D vector |

#### `audit_logs`
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| actor_user_id | INT | FK(users.id) | Who performed action |
| action | VARCHAR(255) | | |
| details | JSON | | |
| timestamp | DATETIME | | |

#### `notifications` 
| Column | Type | Constraints | Description |
|---|---|---|---|
| id | INT | PK, Auto Inc | |
| user_id | INT | FK(users.id) | Recipient |
| type | ENUM | 'LATE', 'ABSENT', 'WARNING' | |
| channel | ENUM | 'SMS', 'EMAIL' | |
| status | ENUM | 'SENT', 'FAILED', 'PENDING' | |
| sent_at | DATETIME | | |

## 4. API Design (Key Endpoints)

### Auth
- `POST /auth/login`: Returns access token.
- `POST /auth/refresh`: Refresh token.

### Admin
- `POST /admin/users`: Create users (Teacher/Student/Guardian).
- `GET /admin/analytics`: System-wide stats.

### Teacher
- `GET /teacher/classes`: List assigned classes.
- `POST /attendance/session/start`: Create `attendance_sessions` entry (Time window starts).
- `POST /attendance/session/{id}/stop`: Close session manually.
- `POST /attendance/recognize`: Send face encoding/image -> Returns match (Present).

### Logic Implementation (Attendance)
1. **Start Session**: Teacher hits endpoint. `attendance_sessions` entry created. `start_time` recorded.
2. **Recognition Window (0-15m)**:
    - Frontend sends captured face image/encoding to `/attendance/recognize`.
    - Backend matches against `face_encodings`.
    - If match found AND `student_id` in `enrollments` for `class_id`:
        - Create/Update `attendance_records` with status `PRESENT`.
3. **Late Window (15m+)**:
    - If logic detects check-in > 15m from `start_time` -> Mark `LATE`.
4. **Auto-Close (45m)**:
    - Background task checks open sessions.
    - If `now > start_time + 45m`:
        - Close session.
        - Find all `students` in `enrollments` for `class_id` adhering to this session who have NO record.
        - Insert `attendance_records` as `ABSENT`.
        - Trigger Notification Task (Celery).

## 5. Folder Structure

```
/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/ (config, security)
│   │   ├── api/ (routers: v1/)
│   │   ├── db/ (session, base)
│   │   ├── models/ (sql models)
│   │   ├── schemas/ (pydantic)
│   │   ├── services/ (business logic: face, notification)
│   │   └── tasks/ (celery tasks)
│   ├── requirements.txt
│   └── alembic/ (migrations)
├── frontend/
│   ├── src/
│   │   ├── components/ (ui, shared)
│   │   ├── features/ (auth, dashboard, attendance)
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── lib/ (utils, api client)
│   │   └── App.tsx
│   └── ...config files
└── docker-compose.yml
```

## 6. Security & Constraints
- **Passwords**: Bcrypt hashing.
- **Tokens**: JWT with 30min expiry, sliding window via refresh tokens.
- **Face Data**: Stored as 128-float arrays (BLOBs) not raw images.
- **CORS**: Strict allowlist.
