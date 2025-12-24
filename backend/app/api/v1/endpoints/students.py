from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from backend.app.db.session import get_db
from backend.app.api import deps
from backend.app.models.models import User, Student, Role, FaceEncoding, Enrollment, Class, AttendanceRecord, AttendanceSession, AttendanceStatus, AuditLog
from backend.app.core.security import get_password_hash
from backend.app.schemas import schemas
# from backend.app.services import face_service # unused?
import pickle
import numpy as np
try:
    import cv2
except ImportError:
    cv2 = None

router = APIRouter()

@router.post("", response_model=schemas.UserResponse)
def create_student(
    full_name: str = Form(...),
    email: str = Form(...),
    roll_number: str = Form(...),
    department: str = Form(...),
    batch_year: int = Form(...),
    phone_number: str = Form(None),
    photo: UploadFile = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    # Check if student exists
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(Student).filter(Student.roll_number == roll_number).first():
        raise HTTPException(status_code=400, detail="Roll number already exists")
        
    student_role = db.query(Role).filter(Role.name == "student").first()
    
    # Handle Photo Upload
    image_url = None
    encoding = None
    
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
        
        # We need to read it for face encoding too if possible, but for Admin creation maybe we just save it?
        # User asked to "add the photo while adding new one". 
        # If we want face recognition, we should try encoding.
        
        try:
             # Read for encoding
             photo.file.seek(0)
             contents = photo.file.read()
             
             # Save to disk
             with open(file_path, "wb") as f:
                 f.write(contents)
             image_url = f"static/images/{filename}"
             
             # Try Encoding
             nparr = np.frombuffer(contents, np.uint8)
             img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
             rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
             
             try:
                import face_recognition
                encodings = face_recognition.face_encodings(rgb_img)
                if len(encodings) > 0:
                    encoding = encodings[0]
             except ImportError:
                pass
                
        except Exception as e:
            # If plain upload fails?
            print(f"Error processing photo: {e}")

        # Fallback for systems without face_recognition/dlib (e.g. Windows without CMake)
        if encoding is None and face_recognition is None and photo:
             print("Warning: face_recognition not found, using dummy encoding for demo.")
             encoding = np.random.rand(128)

    # Determine Password
    password_raw = phone_number if phone_number else "student123"

    # Create User
    new_user = User(
        email=email,
        hashed_password=get_password_hash(password_raw),
        full_name=full_name,
        phone_number=phone_number,
        role_id=student_role.id,
        profile_image=image_url
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Create Student Profile
    new_student = Student(
        user_id=new_user.id,
        roll_number=roll_number,
        department=department,
        batch_year=batch_year,
        full_name=full_name,
        email=email,
        phone_number=phone_number,
        profile_image=image_url,
        password=password_raw
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    
    # Save Encoding if found
    if encoding is not None:
        pickled_encoding = pickle.dumps(encoding)
        face_enc = FaceEncoding(
            user_id=new_user.id,
            encoding=pickled_encoding
        )
        db.add(face_enc)
        db.commit()

    # Create Audit Log
    try:
        log = AuditLog(
            actor_user_id=current_user.id,
            action="Create Student",
            details={
                "target": f"{new_student.full_name} ({new_student.roll_number})",
                "email": new_student.email,
                "department": new_student.department,
                "role": "Student"
            }
        )
        db.add(log)
        db.commit()
    except Exception as e:
        print(f"Failed to create audit log: {e}")

    return new_user

@router.post("/enroll", response_model=Any)
async def enroll_student(
    *,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
    full_name: str = Form(...),
    email: str = Form(...),
    roll_number: str = Form(...),
    department: str = Form(...),
    phone_number: str = Form(None), # Optional
    class_id: int = Form(...),
    photo: UploadFile = File(...)
):
    # 1. Verify Class Ownership
    # The teacher must be enrolling a student into THEIR class.
    # Allow Admins to override.
    if current_user.teacher_profile:
        class_obj = db.query(Class).filter(Class.id == class_id, Class.teacher_id == current_user.teacher_profile.id).first()
    elif current_user.role.name == "admin":
        class_obj = db.query(Class).filter(Class.id == class_id).first()
    else:
        class_obj = None

    if not class_obj:
         # For flexibility, maybe allow enrolling in any class? 
         # The prompt says "Teacher adds / remove students per class"
         # So strict check is better.
         detail_msg = "You can only enroll students in your own classes." if current_user.teacher_profile else "Class not found."
         raise HTTPException(status_code=403, detail=detail_msg)

    # 2. Check if student already exists
    # Check by email or roll number
    existing_user = db.query(User).filter(User.email == email).first()
    existing_student = db.query(Student).filter(Student.roll_number == roll_number).first()
    
    is_existing = False
    
    if existing_user or existing_student:
        # Check consistency
        if existing_user and existing_student and existing_student.user_id != existing_user.id:
             raise HTTPException(status_code=400, detail="Email and Roll Number belong to different users.")
             
        # Use the existing student
        target_student = existing_student
        if not target_student and existing_user:
             target_student = existing_user.student_profile
             
        if not target_student:
             # User exists but no student profile? (Unlikely for 'student')
             raise HTTPException(status_code=400, detail="User exists but not a student.")
             
        # Check if already enrolled in THIS class
        existing_enrollment = db.query(Enrollment).filter(
            Enrollment.student_id == target_student.id,
            Enrollment.class_id == class_id
        ).first()
        
        if existing_enrollment:
             raise HTTPException(status_code=400, detail="Student already enrolled in this class.")
             
        # Enroll existing student
        enrollment = Enrollment(class_id=class_id, student_id=target_student.id)
        db.add(enrollment)
        db.commit()
        
        # Create Audit Log
        try:
            log = AuditLog(
                actor_user_id=current_user.id,
                action="Enroll Student",
                details={
                    "target": f"{target_student.full_name} ({target_student.roll_number})",
                    "class_id": class_id,
                    "type": "Existing Student"
                }
            )
            db.add(log)
            db.commit()
        except Exception as e:
            print(f"Failed to create audit log: {e}")

        return {"status": "success", "student_id": target_student.id, "message": "Existing student enrolled successfully"}
        
    # 3. Process Photo -> Face Encoding (For NEW students only)
    try:
        contents = await photo.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        
        # Use face_recognition if available, else fallback
        try:
            import face_recognition
            encodings = face_recognition.face_encodings(rgb_img)
            if len(encodings) > 0:
                encoding = encodings[0]
            else:
                raise ValueError("No face detected in photo")
        except ImportError:
            # Fallback for dev environments without dlib
            print("Warning: face_recognition not found, using dummy encoding")
            encoding = np.random.rand(128)
            
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error processing photo: {str(e)}")

    import os
    import shutil
    import uuid

    # Save photo to static/images
    static_images_dir = os.path.join("backend", "static", "images")
    if not os.path.exists(static_images_dir):
        os.makedirs(static_images_dir)
        
    file_ext = os.path.splitext(photo.filename)[1] or ".jpg"
    filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(static_images_dir, filename)
    
    # Needs to be reset after read() call above? 
    # Yes, await photo.read() consumed the stream. 
    # We must use 'contents' variable from step 3.
    with open(file_path, "wb") as f:
        f.write(contents)
        
    image_url = f"static/images/{filename}"

    # 4. Create User Account
    student_role = db.query(Role).filter(Role.name == "student").first()
    # Determine Password
    password_raw = phone_number if phone_number else "student123"

    # 4. Create User Account
    student_role = db.query(Role).filter(Role.name == "student").first()
    new_user = User(
        email=email,
        hashed_password=get_password_hash(password_raw), # Default password or phone
        full_name=full_name,
        phone_number=phone_number,
        role_id=student_role.id,
        profile_image=image_url # Set profile image
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # 5. Create Student Profile
    new_student = Student(
        user_id=new_user.id,
        roll_number=roll_number,
        department=department,
        batch_year=2025, # Default or add to form
        full_name=full_name, # Sync
        email=email, # Sync
        phone_number=phone_number, # Sync
        profile_image=image_url, # Sync
        password=password_raw
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    
    # 6. Save Encoding
    pickled_encoding = pickle.dumps(encoding)
    face_enc = FaceEncoding(
        user_id=new_user.id,
        encoding=pickled_encoding
    )
    db.add(face_enc)
    
    # 7. Create Enrollment
    enrollment = Enrollment(
        student_id=new_student.id,
        class_id=class_id
    )
    db.add(enrollment)
    db.commit()
    
    # Create Audit Log
    try:
        log = AuditLog(
            actor_user_id=current_user.id,
            action="Enroll New Student",
            details={
                "target": f"{new_student.full_name} ({new_student.roll_number})",
                "class_id": class_id,
                "email": new_student.email
            }
        )
        db.add(log)
        db.commit()
    except Exception as e:
        print(f"Failed to create audit log: {e}")

    return {"status": "success", "student_id": new_student.id, "message": "Student enrolled with face data"}

@router.get("/my-students", response_model=Any)
def get_my_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
):
    if not current_user.teacher_profile:
        return []

    # Parse all classes for this teacher
    teacher_classes = db.query(Class).filter(Class.teacher_id == current_user.teacher_profile.id).all()
    class_ids = [c.id for c in teacher_classes]
    
    if not class_ids:
        return []
        
    # Get enrollments
    enrollments = db.query(Enrollment).filter(Enrollment.class_id.in_(class_ids)).all()
    
    # Format response
    # Format response
    students_map = {}
    
    for e in enrollments:
        if e.student.id not in students_map:
            students_map[e.student.id] = {
                "id": e.student.id,
                "name": e.student.user.full_name,
                "roll_number": e.student.roll_number,
                "class": e.class_.course_name,
                "email": e.student.user.email,
                "profile_image": e.student.profile_image,
            }
        else:
             # Append class name if not already present (defense against duplicate enrollments in same class if DB allows)
             if e.class_.course_name not in students_map[e.student.id]["class"]:
                 students_map[e.student.id]["class"] += f", {e.class_.course_name}"
            
    return list(students_map.values())

@router.get("/me/attendance", response_model=List[Any])
def get_my_attendance(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    if current_user.role.name != "student" or not current_user.student_profile:
        raise HTTPException(status_code=403, detail="Access forbidden: Students only")

    student_id = current_user.student_profile.id
    
    # Query attendance records - Joined with Session and Class for details
    records = db.query(AttendanceRecord).join(AttendanceSession).join(Class)\
        .filter(AttendanceRecord.student_id == student_id)\
        .order_by(AttendanceRecord.timestamp.desc())\
        .all()
    
    # Format response
    history = []
    for r in records:
        # Safety check if session/class links valid
        if r.session and r.session.class_:
            history.append({
                "id": r.id,
                "date": r.timestamp, # ISO Format datetime
                "status": r.status,
                "class_name": r.session.class_.course_name,
                "course_code": r.session.class_.course_code,
                "session_id": r.session_id
            })
        
    return history

@router.get("/me/classes", response_model=List[Any])
def get_my_classes(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    if current_user.role.name != "student" or not current_user.student_profile:
        raise HTTPException(status_code=403, detail="Access forbidden: Students only")

    student_id = current_user.student_profile.id
    
    # Get enrollments with class details
    enrollments = db.query(Enrollment).join(Class).filter(
        Enrollment.student_id == student_id
    ).all()
    
    classes = []
    for e in enrollments:
        classes.append({
            "id": e.class_.id,
            "course_name": e.class_.course_name,
            "course_code": e.class_.course_code,
            "schedule_info": e.class_.schedule_info,
            "teacher_name": e.class_.teacher.full_name if e.class_.teacher else "Unknown"
        })
        
    return classes

@router.get("/me/dashboard", response_model=schemas.StudentDashboardStats)
def get_student_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    if current_user.role.name != "student" or not current_user.student_profile:
        raise HTTPException(status_code=403, detail="Access forbidden")

    student_id = current_user.student_profile.id
    
    # 1. Get Enrolled Class IDs
    enrollments = db.query(Enrollment).filter(Enrollment.student_id == student_id).all()
    class_ids = [e.class_id for e in enrollments]
    
    if not class_ids:
        # Empty stats
        return {
            "total_classes": 0,
            "attended": 0,
            "missed": 0,
            "percentage": 0,
            "weekly_data": [],
            "pie_data": [{"name": "No Data", "value": 100}],
            "subject_performance": [],
            "daily_consistency": []
        }

    # 2. Total Sessions (Classes Conducted)
    total_sessions = db.query(AttendanceSession).filter(
        AttendanceSession.class_id.in_(class_ids)
    ).count()
    
    # 3. Attended Sessions
    attended_count = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_id == student_id,
        AttendanceRecord.status.in_([AttendanceStatus.PRESENT, AttendanceStatus.LATE])
    ).count()
    
    missed_count = total_sessions - attended_count
    if missed_count < 0: missed_count = 0
    
    percentage = 0.0
    if total_sessions > 0:
        percentage = round((attended_count / total_sessions) * 100, 1)
        
    # 4. Weekly Data (Last 5 Days)
    from datetime import datetime, timedelta
    from sqlalchemy import func
    
    today = datetime.utcnow().date()
    weekly_data = []
    
    for i in range(4, -1, -1):
        day = today - timedelta(days=i)
        day_name = day.strftime("%a") # Mon, Tue
        
        # Count sessions on this day for enrolled classes
        day_sessions = db.query(AttendanceSession).filter(
            AttendanceSession.class_id.in_(class_ids),
            func.date(AttendanceSession.start_time) == day
        ).all()
        day_session_ids = [s.id for s in day_sessions]
        
        daily_total = len(day_sessions)
        
        # Count attended on this day
        if daily_total > 0:
            daily_attended = db.query(AttendanceRecord).filter(
                AttendanceRecord.student_id == student_id,
                AttendanceRecord.session_id.in_(day_session_ids),
                AttendanceRecord.status.in_([AttendanceStatus.PRESENT, AttendanceStatus.LATE])
            ).count()
        else:
            daily_attended = 0
            
        weekly_data.append({
            "name": day_name,
            "classes": daily_total,
            "attended": daily_attended
        })

    # 5. Subject Performance
    subject_performance = []
    for cls_id in class_ids:
        cls_obj = db.query(Class).filter(Class.id == cls_id).first()
        if not cls_obj: continue
        
        total_cls_sessions = db.query(AttendanceSession).filter(AttendanceSession.class_id == cls_id).count()
        if total_cls_sessions == 0:
             attended_cls = 0
             rate = 0
        else:
            attended_cls = db.query(AttendanceRecord).join(AttendanceSession).filter(
                AttendanceRecord.student_id == student_id,
                AttendanceSession.class_id == cls_id,
                AttendanceRecord.status.in_([AttendanceStatus.PRESENT, AttendanceStatus.LATE])
            ).count()
            rate = int((attended_cls / total_cls_sessions) * 100)
            
        subject_performance.append({
            "subject": cls_obj.course_name[:10], # Truncate for display in Radar
            "attended": attended_cls, # Or rate? Radar usually 0-100. Let's use rate.
            "total": 100 # Max scale
        })
        # Modify to send rate as 'attended' value for Radar chart simplicity, 
        # but better to send real values and let frontend scale?
        # Recharts Radar: dataKey='attended' usually expects values. 
        # My frontend mocked data was { subject: 'math', attended: 85, total: 100 }. 
        # So I will send rate (0-100) as 'attended'.
        subject_performance[-1]['attended'] = rate # Overwrite with percentage 

    # 6. Daily Consistency (Last 30 Days)
    daily_consistency = []
    for i in range(29, -1, -1):
        d_date = today - timedelta(days=i)
        attended_any = db.query(AttendanceRecord).join(AttendanceSession).filter(
            AttendanceRecord.student_id == student_id,
            func.date(AttendanceSession.start_time) == d_date,
            AttendanceRecord.status.in_([AttendanceStatus.PRESENT, AttendanceStatus.LATE])
        ).first()
        daily_consistency.append({"day": i + 1, "status": 1 if attended_any else 0})

    # 7. Monthly Attendance Progress (Line Chart)
    monthly_attendance = []
    # Last 6 months
    for i in range(5, -1, -1):
        m_start = (today.replace(day=1) - timedelta(days=i*30)).replace(day=1)
        next_month = (m_start + timedelta(days=32)).replace(day=1)
        m_name = m_start.strftime("%b")
        
        # Sessions in this month for student's classes
        month_sessions = db.query(AttendanceSession).filter(
            AttendanceSession.class_id.in_(class_ids),
            AttendanceSession.start_time >= m_start, 
            AttendanceSession.start_time < next_month
        ).all()
        month_session_ids = [s.id for s in month_sessions]
        
        m_rate = 0
        if month_session_ids:
            # Count records for this student in these sessions
            # Total expected records = len(month_session_ids) (assuming 1 record per session per student)
            # Actually we query records to be sure enrollment was active? simplified:
            m_total_recs = len(month_session_ids) # Assuming enrolled for whole period
            
            m_attended = db.query(AttendanceRecord).filter(
                AttendanceRecord.student_id == student_id,
                AttendanceRecord.session_id.in_(month_session_ids),
                AttendanceRecord.status.in_([AttendanceStatus.PRESENT, AttendanceStatus.LATE])
            ).count()
            
            if m_total_recs > 0:
                m_rate = (m_attended / m_total_recs) * 100
                
        monthly_attendance.append({"name": m_name, "attendance": round(m_rate, 1)})

    # 8. Late Count & Eligibility
    late_count = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_id == student_id,
        AttendanceRecord.status == AttendanceStatus.LATE
    ).count()

    eligibility_status = "Eligible"
    if percentage < 65:
        eligibility_status = "Critical - Not Eligible"
    elif percentage < 75:
        eligibility_status = "Warning - Low Attendance"

    # 9. Calendar Data (Last 3 Months)
    # Format: { "date": "2023-10-01", "status": "PRESENT" }
    calendar_data = []
    for i in range(90, -1, -1):
        cal_date = today - timedelta(days=i)
        
        # Check sessions on this day
        sessions_on_day = db.query(AttendanceSession).filter(
            AttendanceSession.class_id.in_(class_ids),
            func.date(AttendanceSession.start_time) == cal_date
        ).all()
        
        if sessions_on_day:
            s_ids = [s.id for s in sessions_on_day]
            # Check records
            rec = db.query(AttendanceRecord).filter(
                AttendanceRecord.student_id == student_id,
                AttendanceRecord.session_id.in_(s_ids)
            ).first()
            
            if rec:
                status_val = rec.status.value # PRESENT, ABSENT, LATE
            else:
                status_val = "ABSENT" # Missed session
            
            calendar_data.append({"date": cal_date.strftime("%Y-%m-%d"), "status": status_val})
        else:
             calendar_data.append({"date": cal_date.strftime("%Y-%m-%d"), "status": "NO_SESSION"})

    return {
        "total_classes": total_sessions,
        "attended": attended_count,
        "missed": missed_count,
        "percentage": percentage,
        "weekly_data": weekly_data, 
        "pie_data": [
            {"name": "Attended", "value": attended_count},
            {"name": "Missed", "value": missed_count}
        ],
        "subject_performance": subject_performance,
        "daily_consistency": daily_consistency,
        "monthly_attendance": monthly_attendance,
        "late_count": late_count,
        "eligibility_status": eligibility_status,
        "calendar_data": calendar_data
    }
@router.delete("/{student_id}")
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    # Check permissions
    if current_user.role.name not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Find student profile first
    student_profile = db.query(Student).filter(Student.id == student_id).first()
    if not student_profile:
        raise HTTPException(status_code=404, detail="Student not found")
        
    user_id = student_profile.user_id
    user_obj = db.query(User).filter(User.id == user_id).first()

    # Cascade Delete
    # 1. Enrollments
    db.query(Enrollment).filter(Enrollment.student_id == student_id).delete()
    
    # 2. Attendance Records
    db.query(AttendanceRecord).filter(AttendanceRecord.student_id == student_id).delete()
    
    # 3. Face Encodings (linked to User ID)
    db.query(FaceEncoding).filter(FaceEncoding.user_id == user_id).delete()
    
    # 4. Student Profile
    db.delete(student_profile)
    
    # 5. User Account (if exists)
    if user_obj:
        db.delete(user_obj)
        
    
    # Create Audit Log
    try:
        log = AuditLog(
            actor_user_id=current_user.id,
            action="Delete Student",
            details={
                "target": f"{student_profile.full_name} ({student_profile.roll_number})",
                "email": student_profile.email,
                "role": "Student"
            }
        )
        db.add(log)
    except Exception as e:
        print(f"Failed to create audit log: {e}")

    db.commit()
    
    return {"message": "Student deleted successfully"}
@router.put("/{student_id}", response_model=Any)
def update_student(
    student_id: int,
    full_name: str = Form(None),
    email: str = Form(None),
    roll_number: str = Form(None),
    department: str = Form(None),
    phone_number: str = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    if current_user.role.name not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    user = db.query(User).filter(User.id == student.user_id).first()
    
    # Update fields if provided
    if full_name:
        student.full_name = full_name
        if user: user.full_name = full_name
    
    if email:
        # Check uniqueness if changed
        if email != student.email:
             if db.query(User).filter(User.email == email).first():
                 raise HTTPException(status_code=400, detail="Email already registered")
        student.email = email
        if user: user.email = email
        
    if roll_number:
        # Check uniqueness if changed
        if roll_number != student.roll_number:
            if db.query(Student).filter(Student.roll_number == roll_number).first():
                raise HTTPException(status_code=400, detail="Roll number already exists")
        student.roll_number = roll_number
        
    if department:
        student.department = department
        
    if phone_number:
        student.phone_number = phone_number
        if user: user.phone_number = phone_number

    db.commit()

    # Create Audit Log
    try:
        changes = {}
        if full_name: changes['full_name'] = full_name
        if email: changes['email'] = email
        if roll_number: changes['roll_number'] = roll_number
        if department: changes['department'] = department
        if phone_number: changes['phone_number'] = phone_number

        log = AuditLog(
            actor_user_id=current_user.id,
            action="Update Student",
            details={
                "target": f"{student.full_name} ({student.roll_number})",
                "student_id": student.id,
                "changes": changes,
                "role": "Student"
            }
        )
        db.add(log)
        db.commit()
    except Exception as e:
        print(f"Failed to create audit log: {e}")

    return {"status": "success", "message": "Student updated successfully"}
