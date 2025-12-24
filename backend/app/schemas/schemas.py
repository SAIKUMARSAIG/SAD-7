from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any
from datetime import datetime
from backend.app.models.models import RoleName, AttendanceStatus, SessionStatus, NotificationType, NotificationChannel

# Token
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

# User
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone_number: Optional[str] = None
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    password: str
    role_id: int

# Teacher Profile
class TeacherProfile(BaseModel):
    id: int
    department: str
    designation: Optional[str] = None
    
    class Config:
        from_attributes = True

class StudentProfile(BaseModel):
    id: int
    roll_number: str
    department: str
    batch_year: int
    
    class Config:
        from_attributes = True

class UserResponse(UserBase):
    id: int
    role_id: int
    created_at: datetime
    profile_image: Optional[str] = None
    teacher_profile: Optional[TeacherProfile] = None
    student_profile: Optional[StudentProfile] = None

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    password: Optional[str] = None

# Teacher
class TeacherCreate(BaseModel):
    user: UserCreate
    department: str
    designation: Optional[str] = None

class TeacherUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None


# Student
class StudentCreate(BaseModel):
    user: UserCreate
    roll_number: str
    department: str
    batch_year: int
    guardian_email: Optional[EmailStr] = None # For creating guardian automatically or linking

# Attendance Session
class SessionCreate(BaseModel):
    class_id: int
    # Location data can be added here

class SessionResponse(BaseModel):
    id: int
    class_id: int
    start_time: datetime
    status: SessionStatus
    
    class Config:
        from_attributes = True

# Recognition Input
class FaceRecognitionRequest(BaseModel):
    image_base64: str # Base64 encoded image
    session_id: int

class RecognitionResponse(BaseModel):
    student_id: Optional[int]
    status: str # "MATCHED", "NO_MATCH", "ALREADY_MARKED"
    student_name: Optional[str]
    student_image: Optional[str] = None

# Analytics
class ChartDataPoint(BaseModel):
    name: str # Label, e.g. "Mon" or "CS"
    value: float # Generic value
    fill: Optional[str] = None # Optional color override

class WeeklyAttendanceData(BaseModel):
    name: str # e.g. "Mon"
    present: int
    absent: int
    late: Optional[int] = 0

class PieChartData(BaseModel):
    name: str
    value: int
    fill: Optional[str] = None

# Admin Stats
class AdminDashboardStats(BaseModel):
    total_students: int
    total_teachers: int
    attendance_rate: float
    total_classes: int
    weekly_trends: List[WeeklyAttendanceData]
    dept_breakdown: List[Any] # {name: str, students: int, teachers: int}
    system_load: List[Any] # {time: str, load: int} - Mocked
    top_classes: List[Any] # {class: str, rate: int}
    device_usage: List[PieChartData] # Mocked

# Teacher Stats
class TeacherDashboardStats(BaseModel):
    total_classes: int
    todays_attendance: float # percentage
    total_students: int
    reports_pending: int
    weekly_data: List[WeeklyAttendanceData]
    pie_data: List[PieChartData]
    engagement_data: List[Any] # {session: str, engagement: int}
    punctuality_data: List[Any] # {class: str, onTime: int, late: int}

# Student Stats
class StudentDashboardStats(BaseModel):
    total_classes: int
    attended: int
    missed: int
    percentage: float
    weekly_data: List[Any] # {name: str, classes: int, attended: int}
    pie_data: List[PieChartData]
    subject_performance: List[Any] # {subject: str, attended: int, total: int}
    daily_consistency: List[Any] # {day: int, status: int}
    monthly_attendance: List[Any] # {name: str, attendance: float}
    late_count: int
    eligibility_status: str
    calendar_data: List[Any] # {date: str, status: str}


# Class
class ClassCreate(BaseModel):
    course_name: str
    course_code: str
    teacher_id: int
    schedule_info: Optional[Any] = None

class ClassResponse(BaseModel):
    id: int
    course_name: str
    course_code: str
    teacher_id: int
    schedule_info: Optional[Any] = None
    
    class Config:
        from_attributes = True

class EnrollmentCreate(BaseModel):
    student_id: int

class EnrollmentResponse(BaseModel):
    id: int
    class_id: int
    student_id: int
    
    class Config:
        from_attributes = True
class ManualAttendanceUpdate(BaseModel):
    student_id: int
    status: AttendanceStatus

class AuditLogResponse(BaseModel):
    id: int
    action: str
    actor_name: str
    actor_role: str
    target: str # derived from details or just generic
    timestamp: datetime
    status: str = "Success" # Defaulting for now as DB might not store status explicitly in earlier migrations
    details: Optional[Any] = None

    class Config:
        from_attributes = True
