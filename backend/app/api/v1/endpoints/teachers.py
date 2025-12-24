from typing import List
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.db.session import get_db
from backend.app.api import deps
from backend.app.models.models import User, Teacher, Role, Class, Enrollment, AttendanceSession, AttendanceRecord, AttendanceStatus, Student
from backend.app.schemas import schemas
from backend.app.core.security import get_password_hash
from datetime import datetime, timedelta, date

router = APIRouter()

@router.get("", response_model=List[schemas.UserResponse])
def get_teachers(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    teachers = db.query(User).join(Teacher).all()
    return teachers

@router.get("/me/dashboard", response_model=schemas.TeacherDashboardStats)
def get_teacher_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user), # Can be teacher
):
    # Ensure user is teacher
    if not current_user.teacher_profile:
        # Fallback if admin is viewing or something, but usually for teacher themselves
        raise HTTPException(status_code=403, detail="Not a teacher")

    teacher_id = current_user.teacher_profile.id
    
    # 1. Total Classes
    total_classes = db.query(Class).filter(Class.teacher_id == teacher_id).count()
    
    # 2. Total Students (Unique enrolled)
    total_students = db.query(Enrollment.student_id)\
        .join(Class, Enrollment.class_id == Class.id)\
        .filter(Class.teacher_id == teacher_id)\
        .distinct().count()
        
    # 3. Today's Attendance
    today = date.today()
    todays_sessions = db.query(AttendanceSession)\
        .join(Class)\
        .filter(Class.teacher_id == teacher_id)\
        .filter(func.date(AttendanceSession.start_time) == today)\
        .all()
        
    todays_present = 0
    todays_total_records = 0
    
    for session in todays_sessions:
        records = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == session.id).all()
        todays_total_records += len(records)
        todays_present += sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
        
    todays_attendance_pct = 0.0
    if todays_total_records > 0:
        todays_attendance_pct = round((todays_present / todays_total_records) * 100, 1)
        
    # 4. Reports Pending (Mock logic: sessions not ended? or actually just Mock for now as requested "very interactive")
    # Let's say sessions from yesterday that don't have records? Or just hardcode logic.
    reports_pending = 3 # Placeholder
    
    # 5. Weekly Attendance (Last 7 days)
    weekly_data = []
    for i in range(6, -1, -1):
        day_date = today - timedelta(days=i)
        day_name = day_date.strftime("%a") # Mon
        
        # Get sessions for this day
        sessions = db.query(AttendanceSession)\
            .join(Class)\
            .filter(Class.teacher_id == teacher_id)\
            .filter(func.date(AttendanceSession.start_time) == day_date)\
            .all()
            
        daily_present = 0
        daily_absent = 0
        
        for s in sessions:
            present_count = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == s.id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            absent_count = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == s.id, AttendanceRecord.status != AttendanceStatus.PRESENT).count()
            daily_present += present_count
            daily_absent += absent_count
            
        weekly_data.append({
            "name": day_name,
            "present": daily_present,
            "absent": daily_absent
        })
        
    # ... (existing weekly data logic) ...
        
    # 6. Overall Status (Pie Chart)
    # Aggregate all time
    all_sessions_subquery = db.query(AttendanceSession.id).join(Class).filter(Class.teacher_id == teacher_id).subquery()
    
    total_present_all = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(all_sessions_subquery), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
    total_absent_all = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(all_sessions_subquery), AttendanceRecord.status == AttendanceStatus.ABSENT).count()
    total_late_all = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(all_sessions_subquery), AttendanceRecord.status == AttendanceStatus.LATE).count()
    
    pie_data = [
        {"name": "Present", "value": total_present_all, "fill": "var(--color-present)"},
        {"name": "Absent", "value": total_absent_all, "fill": "var(--color-absent)"},
        {"name": "Late", "value": total_late_all, "fill": "var(--color-late)"},
    ]

    # 7. Engagement Trends (Proxy: Attendance % per recent session)
    # 8. Punctuality (By Class)
    
    engagement_data = []
    punctuality_data = []

    # Get recent sessions
    recent_sessions = db.query(AttendanceSession).join(Class).filter(Class.teacher_id == teacher_id).order_by(AttendanceSession.start_time.desc()).limit(7).all()
    # Reverse to show chronological
    recent_sessions.reverse()
    
    for s in recent_sessions:
        total_recs = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == s.id).count()
        if total_recs > 0:
            present_recs = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == s.id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            score = int((present_recs / total_recs) * 100)
        else:
            score = 0
            
        # Simplified session label, e.g. "Mon 10am"
        s_label = s.start_time.strftime("%a %H:%M") 
        engagement_data.append({"session": s_label, "engagement": score})

    # Punctuality by Class
    teacher_classes = db.query(Class).filter(Class.teacher_id == teacher_id).all()
    
    for cls in teacher_classes:
        # Get all records for this class
        recs = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id == cls.id).all()
        on_time = sum(1 for r in recs if r.status == AttendanceStatus.PRESENT)
        late = sum(1 for r in recs if r.status == AttendanceStatus.LATE)
        
        # Only add if there's data
        if on_time > 0 or late > 0:
            punctuality_data.append({
                "class": cls.course_code,
                "onTime": on_time,
                "late": late
            })

    return {
        "total_classes": total_classes,
        "todays_attendance": todays_attendance_pct,
        "total_students": total_students,
        "reports_pending": reports_pending,
        "weekly_data": weekly_data,
        "pie_data": pie_data,
        "engagement_data": engagement_data,
        "punctuality_data": punctuality_data
    }

@router.get("/me/history")
def get_teacher_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
):
    if not current_user.teacher_profile:
        raise HTTPException(status_code=403, detail="Not a teacher")

    teacher_id = current_user.teacher_profile.id
    
    # query all sessions for classes taught by this teacher
    sessions = db.query(AttendanceSession)\
        .join(Class)\
        .filter(Class.teacher_id == teacher_id)\
        .order_by(AttendanceSession.start_time.desc())\
        .all()
        
    history_data = []
    for s in sessions:
        # Calculate stats for each session
        present_count = db.query(AttendanceRecord)\
            .filter(AttendanceRecord.session_id == s.id, AttendanceRecord.status == AttendanceStatus.PRESENT)\
            .count()

        late_count = db.query(AttendanceRecord)\
            .filter(AttendanceRecord.session_id == s.id, AttendanceRecord.status == AttendanceStatus.LATE)\
            .count()
            
        absent_count = db.query(AttendanceRecord)\
            .filter(AttendanceRecord.session_id == s.id, AttendanceRecord.status == AttendanceStatus.ABSENT)\
            .count()
            
        total_records = db.query(AttendanceRecord)\
            .filter(AttendanceRecord.session_id == s.id)\
            .count()
        
        history_data.append({
            "id": s.id,
            "course_name": s.class_.course_name,
            "course_code": s.class_.course_code,
            "date": s.start_time,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "status": s.status,
            "present_count": present_count,
            "late_count": late_count,
            "absent_count": absent_count,
            "total_students": total_records
        })
        
    return history_data

@router.get("/me/attendance-records")
def get_teacher_attendance_records(
    class_id: int = None,
    student_name: str = None,
    status: AttendanceStatus = None,
    start_date: date = None,
    end_date: date = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
):
    if not current_user.teacher_profile:
        raise HTTPException(status_code=403, detail="Not a teacher")

    teacher_id = current_user.teacher_profile.id
    
    # Build query
    query = db.query(AttendanceRecord)\
        .join(AttendanceSession)\
        .join(Class)\
        .filter(Class.teacher_id == teacher_id)
        
    if class_id:
        query = query.filter(Class.id == class_id)
        
    # Join Student if search by name is needed, or just to eager load if not already joined?
    # Actually, SQLAlchemy usually handles joins automatically if accessing attributes, but for filtering we need explicit join if filtering on related table column
    query = query.join(Student)
    
    if student_name:
        query = query.filter(Student.full_name.ilike(f"%{student_name}%"))
        
    if status:
        query = query.filter(AttendanceRecord.status == status)
        
    if start_date:
        query = query.filter(func.date(AttendanceSession.start_time) >= start_date)
        
    if end_date:
        query = query.filter(func.date(AttendanceSession.start_time) <= end_date)
        
    # Limit to last 500 records to prevent overload if no filters
    records = query.order_by(AttendanceSession.start_time.desc()).limit(500).all()
    
    result = []
    for r in records:
        result.append({
            "id": r.id,
            "student_name": r.student.full_name,
            "roll_number": r.student.roll_number,
            "class_name": r.session.class_.course_name,
            "course_code": r.session.class_.course_code,
            "date": r.session.start_time,
            "status": r.status,
            "time": r.timestamp
        })
        
    return result

@router.post("", response_model=schemas.UserResponse)
def create_teacher(
    full_name: str = Form(...),
    email: str = Form(...),
    phone_number: str = Form(...),
    department: str = Form(...),
    designation: str = Form(...),
    photo: UploadFile = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    # Check if user exists
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    # Get Teacher Role
    teacher_role = db.query(Role).filter(Role.name == "teacher").first()
    
    # Validations
    if not phone_number:
         raise HTTPException(status_code=400, detail="Phone number is required for teachers (used as password)")

    # Handle Photo Upload
    image_url = None
    if photo:
        import os
        import shutil
        import uuid
        
        static_images_dir = os.path.join("backend", "static", "images")
        if not os.path.exists(static_images_dir):
            os.makedirs(static_images_dir)
            
        file_ext = os.path.splitext(photo.filename)[1] or ".jpg"
        filename = f"{uuid.uuid4()}{file_ext}"
        file_path = os.path.join(static_images_dir, filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(photo.file, buffer)
            
        image_url = f"static/images/{filename}"

    # Enforce Password = Phone Number
    password_to_hash = phone_number

    # Create User
    new_user = User(
        email=email,
        hashed_password=get_password_hash(password_to_hash),
        full_name=full_name,
        phone_number=phone_number,
        role_id=teacher_role.id,
        profile_image=image_url
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Create Teacher Profile
    new_teacher = Teacher(
        user_id=new_user.id,
        department=department,
        designation=designation,
        full_name=full_name, # Sync
        email=email, # Sync
        phone_number=phone_number, # Sync
        profile_image=image_url, # Sync
        password=phone_number # Sync password for reference
    )
    db.add(new_teacher)
    db.commit()
    db.refresh(new_teacher) # user.teacher_profile needs refresh
    
    return new_user

@router.put("/{teacher_id}", response_model=schemas.UserResponse)
def update_teacher(
    teacher_id: int,
    teacher_update: schemas.TeacherUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    teacher = db.query(User).filter(User.id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
        
    # Update User fields
    if teacher_update.full_name:
        teacher.full_name = teacher_update.full_name
    if teacher_update.email:
        # Check uniqueness if email is changing
        if teacher_update.email != teacher.email:
             existing = db.query(User).filter(User.email == teacher_update.email).first()
             if existing:
                 raise HTTPException(status_code=400, detail="Email already registered")
        teacher.email = teacher_update.email
    if teacher_update.phone_number:
        teacher.phone_number = teacher_update.phone_number
        
    # Update Teacher Profile fields
    if teacher.teacher_profile:
        if teacher_update.department:
            teacher.teacher_profile.department = teacher_update.department
        if teacher_update.designation:
            teacher.teacher_profile.designation = teacher_update.designation
            
        # Sync denormalized fields
        if teacher_update.full_name:
            teacher.teacher_profile.full_name = teacher_update.full_name
        if teacher_update.email:
             teacher.teacher_profile.email = teacher_update.email
        if teacher_update.phone_number:
            teacher.teacher_profile.phone_number = teacher_update.phone_number
            
    db.commit()
    db.refresh(teacher)
    return teacher

@router.delete("/{teacher_id}")
def delete_teacher(
    teacher_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    teacher_user = db.query(User).filter(User.id == teacher_id).first()
    if not teacher_user:
        raise HTTPException(status_code=404, detail="Teacher not found")
        
    # Cascade delete all classes owned by teacher
    # 1. Get teacher profile ID
    if teacher_user.teacher_profile:
        t_id = teacher_user.teacher_profile.id
        
        # Find all classes
        classes = db.query(Class).filter(Class.teacher_id == t_id).all()
        for cls in classes:
            # Delete Enrollments
            db.query(Enrollment).filter(Enrollment.class_id == cls.id).delete()
            # Delete Sessions
            db.query(AttendanceSession).filter(AttendanceSession.class_id == cls.id).delete()
            # Delete Class
            db.delete(cls)
            
        # Now delete profile
        db.delete(teacher_user.teacher_profile)
        
    db.delete(teacher_user)
    db.commit()
    return {"message": "Teacher deleted successfully"}

@router.get("/me/analytics")
def get_teacher_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
):
    if not current_user.teacher_profile:
        raise HTTPException(status_code=403, detail="Not a teacher")
    
    teacher_id = current_user.teacher_profile.id
    return _calculate_teacher_analytics(db, teacher_id)

@router.get("/{teacher_id}/analytics")
def get_teacher_analytics_by_id(
    teacher_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin), # Restricted to Admin
):
    # Verify teacher exists
    teacher_user = db.query(User).filter(User.id == teacher_id).first()
    if not teacher_user or not teacher_user.teacher_profile:
        raise HTTPException(status_code=404, detail="Teacher not found")
        
    real_teacher_id = teacher_user.teacher_profile.id
    return _calculate_teacher_analytics(db, real_teacher_id)

def _calculate_teacher_analytics(db: Session, teacher_id: int): 
    today = date.today()
    
    # Helper to get teacher's class IDs
    t_class_ids = [c.id for c in db.query(Class).filter(Class.teacher_id == teacher_id).all()]
    if not t_class_ids:
        return {
            "daily_trend": [],
            "class_performance": [],
            "status_data": [],
            "dow_stats": [],
            "student_risk_list": [],
            "weekly_overview": [],
            "attendance_distribution": [],
            "student_performance_scatter": []
        }

    # 1. Daily Trend (Last 14 Days)
    daily_trend = []
    for i in range(13, -1, -1):
        day = today - timedelta(days=i)
        day_str = day.strftime("%b %d")
        
        # Sessions for this teacher on this day
        sessions = db.query(AttendanceSession).join(Class).filter(Class.teacher_id == teacher_id, func.date(AttendanceSession.start_time) == day).all()
        s_ids = [s.id for s in sessions]
        
        present = 0
        absent = 0
        late = 0
        if s_ids:
            present = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            absent = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.ABSENT).count()
            late = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.LATE).count()
            
        daily_trend.append({"date": day_str, "present": present, "absent": absent, "late": late})

    # 2. Class Performance (Avg Attendance per Class)
    class_performance = []
    classes = db.query(Class).filter(Class.teacher_id == teacher_id).all()
    for cls in classes:
        total = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id == cls.id).count()
        if total > 0:
            present = db.query(AttendanceRecord).join(AttendanceSession).filter(AttendanceSession.class_id == cls.id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
            rate = round((present / total) * 100, 1)
        else:
            rate = 0
        class_performance.append({"class_name": cls.course_code, "rate": rate})
    class_performance.sort(key=lambda x: x['rate'])

    # 3. Status Breakdown (Overall)
    # Join records -> session -> class -> filter teacher
    total_present = db.query(AttendanceRecord).join(AttendanceSession).join(Class).filter(Class.teacher_id == teacher_id, AttendanceRecord.status == AttendanceStatus.PRESENT).count()
    total_absent = db.query(AttendanceRecord).join(AttendanceSession).join(Class).filter(Class.teacher_id == teacher_id, AttendanceRecord.status == AttendanceStatus.ABSENT).count()
    total_late = db.query(AttendanceRecord).join(AttendanceSession).join(Class).filter(Class.teacher_id == teacher_id, AttendanceRecord.status == AttendanceStatus.LATE).count()
    
    status_data = [
        {"name": "PRESENT", "value": total_present},
        {"name": "ABSENT", "value": total_absent},
        {"name": "LATE", "value": total_late}
    ]
    if sum(d["value"] for d in status_data) == 0:
        status_data = [{"name": "No Data", "value": 0}]

    # 4. Day of Week Analysis
    dow_map = {0: 'Mon', 1: 'Tue', 2: 'Wed', 3: 'Thu', 4: 'Fri', 5: 'Sat', 6: 'Sun'}
    dow_stats = []
    all_sessions = db.query(AttendanceSession).join(Class).filter(Class.teacher_id == teacher_id).all()
    for dow in range(7):
        rel_sessions = [s for s in all_sessions if s.start_time.weekday() == dow]
        s_ids = [s.id for s in rel_sessions]
        rate = 0
        if s_ids:
            total = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids)).count()
            if total > 0:
                present = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
                rate = (present / total) * 100
        dow_stats.append({"day": dow_map[dow], "rate": round(rate, 1)})

    # 5. Weekly Overview (Last 8 weeks)
    weekly_overview = []
    for i in range(7, -1, -1):
        w_start = today - timedelta(days=today.weekday()) - timedelta(weeks=i)
        w_end = w_start + timedelta(days=6)
        w_label = w_start.strftime("%d %b")
        
        sessions = db.query(AttendanceSession).join(Class).filter(Class.teacher_id == teacher_id, func.date(AttendanceSession.start_time) >= w_start, func.date(AttendanceSession.start_time) <= w_end).all()
        s_ids = [s.id for s in sessions]
        
        rate = 0
        if s_ids:
            total = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids)).count()
            if total > 0:
                present = db.query(AttendanceRecord).filter(AttendanceRecord.session_id.in_(s_ids), AttendanceRecord.status == AttendanceStatus.PRESENT).count()
                rate = (present / total) * 100
        weekly_overview.append({"week": w_label, "rate": round(rate, 1)})
        
    # 6. Comprehensive Student Performance Analysis
    # Calculates: Risk List, Attendance Distribution, and Performance Scatter
    
    all_student_performances = []
    dist_buckets = {
        "0-50%": 0,
        "50-75%": 0,
        "75-90%": 0,
        "90-100%": 0
    }
    
    # Iterate through each class taught by the teacher
    teacher_classes = db.query(Class).filter(Class.teacher_id == teacher_id).all()
    
    for cls in teacher_classes:
        # Get all sessions for this specific class
        class_sessions = db.query(AttendanceSession).filter(AttendanceSession.class_id == cls.id).all()
        total_class_sessions = len(class_sessions)
        
        if total_class_sessions == 0:
            continue
            
        class_session_ids = [s.id for s in class_sessions]
        
        # Get all students enrolled in this specific class
        class_enrollments = db.query(Enrollment).filter(Enrollment.class_id == cls.id).all()

        for enrollment in class_enrollments:
            stu = enrollment.student
            
            # Fetch all records for this student in this class
            records = db.query(AttendanceRecord).filter(
                AttendanceRecord.student_id == stu.id,
                AttendanceRecord.session_id.in_(class_session_ids)
            ).all()
            
            present_rec = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
            late_rec = sum(1 for r in records if r.status == AttendanceStatus.LATE)
            # absent_rec = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
            
            # Calculate Metrics
            attended_count = present_rec + late_rec
            attendance_rate = (attended_count / total_class_sessions) * 100
            
            # Punctuality: % of attended classes that were ON TIME
            punctuality_rate = 0
            if attended_count > 0:
                punctuality_rate = (present_rec / attended_count) * 100
            
            # Add to master list
            perf = {
                "student_name": stu.user.full_name,
                "roll_number": stu.roll_number,
                "course_name": cls.course_name,
                "course_code": cls.course_code,
                "attendance_rate": round(attendance_rate, 1),
                "punctuality_rate": round(punctuality_rate, 1),
                "missed_classes": total_class_sessions - attended_count,
                "late_count": late_rec
            }
            all_student_performances.append(perf)
            
            # Add to Bucket
            if attendance_rate < 50:
                dist_buckets["0-50%"] += 1
            elif attendance_rate < 75:
                dist_buckets["50-75%"] += 1
            elif attendance_rate < 90:
                dist_buckets["75-90%"] += 1
            else:
                dist_buckets["90-100%"] += 1

    # Derive Risk List
    student_risk_list = [s for s in all_student_performances if s['attendance_rate'] < 75]
    student_risk_list.sort(key=lambda x: x['attendance_rate'])
    
    # Format Distribution
    attendance_distribution = [{"range": k, "count": v} for k, v in dist_buckets.items()]

    return {
        "daily_trend": daily_trend,
        "class_performance": class_performance,
        "status_data": status_data,
        "dow_stats": dow_stats,
        "weekly_overview": weekly_overview,
        "student_risk_list": student_risk_list,
        "attendance_distribution": attendance_distribution,
        "student_performance_scatter": all_student_performances
    }
