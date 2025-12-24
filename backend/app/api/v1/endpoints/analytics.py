from typing import List, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date, timedelta
from backend.app.db.session import get_db
from backend.app.api import deps
from backend.app.models.models import User, Student, Teacher, AttendanceRecord, AttendanceStatus, Class, AttendanceSession
from backend.app.schemas import schemas

router = APIRouter()

@router.get("/stats", response_model=schemas.AdminDashboardStats)
def get_admin_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    # 1. Basic Counts
    total_students = db.query(Student).count()
    total_teachers = db.query(Teacher).count()
    total_classes = db.query(Class).count()
    
    # Simple attendance rate
    total_records = db.query(AttendanceRecord).count()
    present_records = db.query(AttendanceRecord).filter(AttendanceRecord.status == AttendanceStatus.PRESENT).count()
    
    rate = 0.0
    if total_records > 0:
        rate = (present_records / total_records) * 100
        
    today = date.today()
    
    # 2. Overall Attendance Distribution (Pie Chart)
    dist_present = db.query(AttendanceRecord).filter(AttendanceRecord.status == AttendanceStatus.PRESENT).count()
    dist_absent = db.query(AttendanceRecord).filter(AttendanceRecord.status == AttendanceStatus.ABSENT).count()
    dist_late = db.query(AttendanceRecord).filter(AttendanceRecord.status == AttendanceStatus.LATE).count()
    
    attendance_distribution = [
        {"name": "Present", "value": dist_present, "fill": "var(--color-present)"},
        {"name": "Absent", "value": dist_absent, "fill": "var(--color-absent)"},
        {"name": "Late", "value": dist_late, "fill": "var(--color-late)"},
    ]

    # 3. Department-Wise Attendance (Grouped Bar)
    # Get all departments
    depts = db.query(Student.department).distinct().all()
    dept_attendance = []
    
    for (d_name,) in depts:
        if not d_name: continue
        # Find students in this dept (optimized query would join)
        # Avg attendance of students in this dept
        # Join Record -> Student
        total_dept_recs = db.query(AttendanceRecord).join(Student).filter(Student.department == d_name).count()
        if total_dept_recs > 0:
            present_dept = db.query(AttendanceRecord).join(Student).filter(Student.department == d_name, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            avg_att = (present_dept / total_dept_recs) * 100
        else:
            avg_att = 0
        dept_attendance.append({"name": d_name, "attendance": round(avg_att, 1)})

    # 4. Monthly Attendance Trend (Line Chart) - Last 6 Months
    monthly_trends = []
    for i in range(5, -1, -1):
        # Approximate month calculation
        m_start = (today.replace(day=1) - timedelta(days=i*30)).replace(day=1)
        next_month = (m_start + timedelta(days=32)).replace(day=1)
        m_name = m_start.strftime("%b")
        
        # Sessions in this month
        month_sessions = db.query(AttendanceSession).filter(AttendanceSession.start_time >= m_start, AttendanceSession.start_time < next_month).all()
        m_s_ids = [s.id for s in month_sessions]
        
        m_att = 0
        if m_s_ids:
            m_total = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(m_s_ids)).count()
            if m_total > 0:
                m_present = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(m_s_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
                m_att = (m_present / m_total) * 100
        
        monthly_trends.append({"name": m_name, "attendance": round(m_att, 1)})

    # 5. Teacher Activity Analytics (Bar Chart) - Top 5 Active Teachers
    # Classes Assigned vs Sessions Taken
    all_teachers = db.query(Teacher).limit(10).all() # Limit to check
    teacher_activity = []
    for t in all_teachers:
        classes_count = db.query(Class).filter(Class.teacher_id == t.id).count()
        sessions_count = db.query(AttendanceSession).join(Class).filter(Class.teacher_id == t.id).count()
        teacher_activity.append({
            "name": t.user.full_name[:15], # Truncate
            "classes": classes_count,
            "sessions": sessions_count
        })
    teacher_activity.sort(key=lambda x: x['sessions'], reverse=True)
    teacher_activity = teacher_activity[:5]

    # ... (Keep existing Logic for Class Performance/System Load if needed as secondary) ... 
    
    # 6. Top Classes (Attendance Rate)
    all_classes = db.query(Class).all()
    class_stats = []
    for cls in all_classes:
        total_cls_records = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id == cls.id).count()
        if total_cls_records > 0:
            present_cls = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id == cls.id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            cls_rate = round((present_cls / total_cls_records) * 100, 1)
        else:
            cls_rate = 0 
        class_stats.append({"class": cls.course_code, "rate": cls_rate})
    class_stats.sort(key=lambda x: x["rate"], reverse=True)
    top_classes = class_stats[:5] 
    
    # 7. System Load (Active Sessions today by hour)
    system_load = []
    buckets = [8, 10, 12, 14, 16, 18]
    today_sessions = db.query(AttendanceSession).filter(func.date(AttendanceSession.start_time) == date.today()).all()
    for h in buckets:
        count = sum(1 for s in today_sessions if s.start_time.hour >= h and s.start_time.hour < h + 2)
        load_val = min(count * 5, 100)
        system_load.append({"time": f"{h:02d}:00", "load": load_val})

    # 8. User Distribution (Device Usage replacement)
    from backend.app.models.models import Role
    role_counts = db.query(Role.name, func.count(User.id)).join(User).group_by(Role.name).all()
    device_usage = [] 
    for r_name, count in role_counts:
        device_usage.append({"name": r_name.capitalize(), "value": count})
    if not device_usage: device_usage = [{"name": "No Users", "value": 1}]

    # Return
    return {
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_classes": total_classes,
        "attendance_rate": round(rate, 1),
        "weekly_trends": [], # Legacy
        "attendance_distribution": attendance_distribution,
        "dept_attendance": dept_attendance,
        "monthly_trends": monthly_trends,
        "teacher_activity": teacher_activity,
        "dept_breakdown": [], # Legacy
        "system_load": system_load,
        "top_classes": top_classes,
        "device_usage": device_usage
    }

@router.post("/students", response_model=schemas.UserResponse)
def create_student(
    student_in: schemas.StudentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    # Check if user exists
    existing_user = db.query(User).filter(User.email == student_in.user.email).first()
    if existing_user:
         # In prod, raise HTTPException(400, "Email already registered")
         return existing_user
         
    # Create User
    from backend.app.core.security import get_password_hash
    # Get Student Role ID
    from backend.app.models.models import Role
    student_role = db.query(Role).filter(Role.name == "student").first()
    
    new_user = User(
        email=student_in.user.email,
        hashed_password=get_password_hash(student_in.user.password),
        full_name=student_in.user.full_name,
        role_id=student_role.id,
        phone_number=student_in.user.phone_number
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Create Student Profile
    new_student = Student(
        user_id=new_user.id,
        roll_number=student_in.roll_number,
        department=student_in.department,
        batch_year=student_in.batch_year
    )
    db.add(new_student)
    db.commit()
    
    return new_user

@router.get("/students", response_model=List[schemas.UserResponse]) # Simplified schema for list
def get_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    users = db.query(User).join(Student).all()
    return users

@router.get("/attendance-analytics")
def get_attendance_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    today = date.today()
    
    # 1. Daily Trend (Last 14 Days)
    daily_trend = []
    for i in range(13, -1, -1):
        day = today - timedelta(days=i)
        day_str = day.strftime("%b %d")
        
        # Sessions on this day
        sessions = db.query(AttendanceSession).filter(func.date(AttendanceSession.start_time) == day).all()
        s_ids = [s.id for s in sessions]
        
        present = 0
        absent = 0
        if s_ids:
            present = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            absent = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.ABSENT).count()
            
        daily_trend.append({"date": day_str, "present": present, "absent": absent})

    # 2. Hourly Distribution (Peak Times)
    hourly_counts = db.query(func.extract('hour', AttendanceSession.start_time).label('h'), func.count(AttendanceSession.id)).group_by('h').all()
    hourly_dist = [{"hour": int(h), "sessions": c} for h, c in hourly_counts]
    hourly_dist.sort(key=lambda x: x['hour'])
    
    # 3. Status Breakdown
    status_counts = db.query(AttendanceRecord.status, func.count(AttendanceRecord.id)).group_by(AttendanceRecord.status).all()
    status_data = [{"name": s.value, "value": c} for s, c in status_counts]
    if not status_data: status_data = [{"name": "No Data", "value": 0}]

    # 4. Day of Week Analysis
    # 0 = Mon, 6 = Sun
    dow_map = {0: 'Mon', 1: 'Tue', 2: 'Wed', 3: 'Thu', 4: 'Fri', 5: 'Sat', 6: 'Sun'}
    dow_stats = []
    for dow in range(7):
        sessions_dow = db.query(AttendanceSession).all()
        relevant_sessions = [s for s in sessions_dow if s.start_time.weekday() == dow]
        s_ids = [s.id for s in relevant_sessions]
        
        rate = 0
        if s_ids:
            total_recs = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids)).count()
            if total_recs > 0:
                present = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
                rate = (present / total_recs) * 100
        
        dow_stats.append({"day": dow_map[dow], "rate": round(rate, 1)})

    # 5. Student Reliability (Histogram)
    students = db.query(Student).all()
    reliability_buckets = {"Low (<50%)": 0, "Avg (50-75%)": 0, "Good (75-90%)": 0, "Exc (>90%)": 0}
    
    for stu in students:
        total = db.query(AttendanceRecord).filter(AttendanceRecord.student_id == stu.id).count()
        if total > 0:
            present = db.query(AttendanceRecord).filter(AttendanceRecord.student_id == stu.id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            pct = (present / total) * 100
            if pct < 50: reliability_buckets["Low (<50%)"] += 1
            elif pct < 75: reliability_buckets["Avg (50-75%)"] += 1
            elif pct < 90: reliability_buckets["Good (75-90%)"] += 1
            else: reliability_buckets["Exc (>90%)"] += 1
            
    reliability_data = [{"range": k, "count": v} for k, v in reliability_buckets.items()]

    # 6. Top Absenteeism Departments
    depts = db.query(Student.department).distinct().all()
    dept_absentism = []
    for (d_name,) in depts:
        if not d_name: continue
        total_dept = db.query(AttendanceRecord).join(Student).filter(Student.department == d_name).count()
        if total_dept > 0:
            absent_dept = db.query(AttendanceRecord).join(Student).filter(Student.department == d_name, AttendanceRecord.status == AttendanceStatus.ABSENT).count()
            rate = (absent_dept / total_dept) * 100
            dept_absentism.append({"name": d_name, "absent_rate": round(rate, 1)})
    dept_absentism.sort(key=lambda x: x['absent_rate'], reverse=True)
    
    # 7. Late Arrival Trends (Last 7 Days)
    late_trend = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        day_str = day.strftime("%a")
        
        sessions = db.query(AttendanceSession).filter(func.date(AttendanceSession.start_time) == day).all()
        s_ids = [s.id for s in sessions]
        late_count = 0
        if s_ids:
            late_count = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.LATE).count()
        late_trend.append({"day": day_str, "late": late_count})

    # 8. Course Engagement (Avg attendance per course)
    courses = db.query(Class).all()
    course_engagement = []
    for c in courses:
        total = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id == c.id).count()
        if total > 0:
            present = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id == c.id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            rate = (present / total) * 100
            course_engagement.append({"course": c.course_name[:15], "rate": round(rate, 1)})
    course_engagement.sort(key=lambda x: x['rate']) 
    course_engagement = course_engagement[:10]

    # 9. Teacher Impact (Avg attendance)
    teachers = db.query(Teacher).all()
    teacher_impact = []
    for t in teachers:
        cls_ids = [c.id for c in t.classes]
        if cls_ids:
            total = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id.in_(cls_ids)).count()
            if total > 0:
                present = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id.in_(cls_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
                rate = (present / total) * 100
                teacher_impact.append({"teacher": t.user.full_name, "rate": round(rate, 1)})
    teacher_impact.sort(key=lambda x: x['rate'], reverse=True)
    teacher_impact = teacher_impact[:5]

    # 10. Weekly Overview (Last 8 weeks)
    weekly_overview = []
    for i in range(7, -1, -1):
        w_start = today - timedelta(days=today.weekday()) - timedelta(weeks=i)
        w_end = w_start + timedelta(days=6)
        w_label = w_start.strftime("%d %b")
        sessions = db.query(AttendanceSession).filter(func.date(AttendanceSession.start_time) >= w_start, func.date(AttendanceSession.start_time) <= w_end).all()
        s_ids = [s.id for s in sessions]
        rate = 0
        if s_ids:
            total = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids)).count()
            if total > 0:
                present = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
                rate = (present / total) * 100
        weekly_overview.append({"week": w_label, "rate": round(rate, 1)})

    # 11. Attendance Forecast (Linear Regression Projection)
    # Use weekly_overview data
    forecast_data = []
    if len(weekly_overview) >= 2:
        # Prepare x (week index) and y (rate)
        # Filter out weeks with 0 rate if it looks like missing data, or keep if valid 0.
        # Assuming last 8 weeks have valid data or we interpolate.
        valid_points = [(i, w['rate']) for i, w in enumerate(weekly_overview) if w['rate'] > 0]
        
        if len(valid_points) >= 2:
            n = len(valid_points)
            sum_x = sum(p[0] for p in valid_points)
            sum_y = sum(p[1] for p in valid_points)
            sum_xy = sum(p[0] * p[1] for p in valid_points)
            sum_xx = sum(p[0] * p[0] for p in valid_points)
            
            # Allow denominator 0 check
            denom = (n * sum_xx - sum_x * sum_x)
            if denom != 0:
                m = (n * sum_xy - sum_x * sum_y) / denom
                b = (sum_y - m * sum_x) / n
                
                # Add historical with 'actual'
                for i, w in enumerate(weekly_overview):
                    forecast_data.append({"week": w['week'], "actual": w['rate'], "projected": None})
                    
                # Project next 4 weeks
                last_week_start = today - timedelta(days=today.weekday())
                for i in range(1, 5):
                    next_idx = len(weekly_overview) + i - 1
                    proj_val = m * next_idx + b
                    proj_val = max(0, min(100, proj_val)) # Clamp 0-100
                    
                    proj_date = last_week_start + timedelta(weeks=i)
                    w_label = proj_date.strftime("%d %b")
                    
                    forecast_data.append({"week": w_label, "actual": None, "projected": round(proj_val, 1)})
            else:
                 forecast_data = [{"week": w['week'], "actual": w['rate']} for w in weekly_overview]
        else:
             forecast_data = [{"week": w['week'], "actual": w['rate']} for w in weekly_overview]
    else:
        forecast_data = []

    # 12. Attendance vs Performance (Real Attendance, Simulated GPA)
    # Using the previously calculated Student Reliability loop or re-querying
    att_vs_perf = []
    # We can reuse the student loop if we store the percentages. 
    # Let's iterate students again or optimize above. 
    # For now, separate loop to be clean.
    import random
    
    # Get all students with their attendance count
    # Optimized: already fetched 'students' in step 5.
    for stu in students:
        t_recs = db.query(AttendanceRecord).filter(AttendanceRecord.student_id == stu.id).count()
        if t_recs > 0:
            p_recs = db.query(AttendanceRecord).filter(AttendanceRecord.student_id == stu.id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            att_pct = (p_recs / t_recs) * 100
            
            # Simulate GPA: Base correlation + noise
            # Assumption: 100% att -> ~3.8-4.0, 50% -> ~2.0
            # Formula: 1.0 + (att_pct / 100) * 2.8 + random(-0.4, 0.4)
            base_gpa = 1.0 + (att_pct / 100) * 2.5
            noise = random.uniform(-0.3, 0.5)
            final_gpa = max(0.0, min(4.0, base_gpa + noise))
            
            att_vs_perf.append({"attendance": round(att_pct, 1), "gpa": round(final_gpa, 2)})
            
    # 13. User Distribution (Device Usage replacement) - Logic copied from stats for consistency if needed here
    # Or frontend should fetch from stats? The user asked to put it in "AttendanceHistory" which fetches "attendance-analytics".
    from backend.app.models.models import Role
    role_counts = db.query(Role.name, func.count(User.id)).join(User).group_by(Role.name).all()
    device_usage = [] 
    for r_name, count in role_counts:
        device_usage.append({"name": r_name.capitalize(), "value": count})
    if not device_usage: device_usage = [{"name": "No Users", "value": 1}]

    return {
        "daily_trend": daily_trend,
        "hourly_dist": hourly_dist,
        "status_data": status_data,
        "dow_stats": dow_stats,
        "reliability_data": reliability_data,
        "dept_absentism": dept_absentism,
        "late_trend": late_trend,
        "course_engagement": course_engagement,
        "teacher_impact": teacher_impact,
        "weekly_overview": weekly_overview,
        "attendance_forecast": forecast_data,
        "attendance_vs_performance": att_vs_perf,
        "device_usage": device_usage
    }
