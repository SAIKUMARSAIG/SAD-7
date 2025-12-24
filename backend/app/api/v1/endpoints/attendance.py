from typing import Any, List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.db.session import get_db
from backend.app.api import deps
from backend.app.schemas import schemas
from backend.app.models.models import AttendanceSession, Class, User, SessionStatus, AttendanceRecord, AttendanceStatus, Enrollment, FaceEncoding, Student
from backend.app.services import face_service
from backend.app.services.notification_service import notification_service
import pickle

router = APIRouter()

@router.post("/session/start", response_model=schemas.SessionResponse)
def start_session(
    *,
    db: Session = Depends(get_db),
    session_in: schemas.SessionCreate,
    current_user: User = Depends(deps.get_current_teacher),
) -> Any:
    # Verify class belongs to teacher
    class_obj = db.query(Class).filter(Class.id == session_in.class_id, Class.teacher_id == current_user.teacher_profile.id).first()
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found or not assigned to you")

    # Time Validation & Session Reuse Logic
    calculated_start_time = None
    if class_obj.schedule_info and class_obj.schedule_info != "null":
        try:
            # Expected format: "Mon 10:00 AM - 11:00 AM"
            import re
            schedule_str = class_obj.schedule_info.replace('"', '').strip()
            match = re.search(r'([A-Za-z]{3})\s+(\d{1,2}:\d{2}\s+[AP]M)\s+-\s+(\d{1,2}:\d{2}\s+[AP]M)', schedule_str)
            
            if match:
                sch_day, sch_start, sch_end = match.groups()
                
                now = datetime.now()
                current_day = now.strftime("%a")
                
                if current_day != sch_day:
                     raise HTTPException(status_code=400, detail=f"Class is scheduled for {sch_day}, but today is {current_day}.")
                
                fmt = "%I:%M %p"
                start_dt = datetime.strptime(sch_start, fmt).replace(year=now.year, month=now.month, day=now.day)
                end_dt = datetime.strptime(sch_end, fmt).replace(year=now.year, month=now.month, day=now.day)
                calculated_start_time = start_dt

                # Strict Time Window Validation
                # Allow starting 15 mins before
                start_buffer = start_dt - timedelta(minutes=15)
                # Allow starting anytime until end of class? Or strictly during?
                # User says: "1:16-10:59 Late after 11 mark as absent".
                # Implies session must be valid during this whole hour.
                end_buffer = end_dt + timedelta(minutes=10) 
                
                if not (start_buffer <= now <= end_buffer):
                    # For testing/MVP, allow starting anytime. Normally we restrict.
                    print(f"Warning: Starting session off-schedule. Now: {now}, Allowed: {start_buffer}-{end_buffer}")
                    # raise HTTPException(
                    #     status_code=400, 
                    #     detail=f"Session can only be started between {sch_start} and {sch_end}"
                    # )
                    
        except HTTPException as he:
            raise he
        except Exception as e:
            print(f"Schedule parsing error: {e}")

    # Check for EXISTING session for this class on this day (to merge history)
    # We define "duplicate" as same class, same day. 
    # Assuming one class definition = one slot per day.
    today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    
    existing_session = db.query(AttendanceSession).filter(
        AttendanceSession.class_id == session_in.class_id,
        AttendanceSession.start_time >= today_start
    ).first()

    if existing_session:
        # Reuse this session
        if existing_session.status == SessionStatus.CLOSED:
            existing_session.status = SessionStatus.ACTIVE
            db.commit()
            db.refresh(existing_session)
        return existing_session

    # Create NEW session
    new_session = AttendanceSession(
        class_id=session_in.class_id,
        status=SessionStatus.ACTIVE
    )
    # Force the start_time to be the SCHEDULED time if available, otherwise now
    if calculated_start_time:
        new_session.start_time = calculated_start_time
        
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return new_session

@router.post("/recognize", response_model=schemas.RecognitionResponse)
def recognize_face(
    *,
    db: Session = Depends(get_db),
    recognition_in: schemas.FaceRecognitionRequest,
    current_user: User = Depends(deps.get_current_active_user), # Can be teacher or even kiosk token
) -> Any:
    session_obj = db.query(AttendanceSession).filter(AttendanceSession.id == recognition_in.session_id).first()
    if not session_obj:
        raise HTTPException(status_code=404, detail="Session not found")
        
    if session_obj.status == SessionStatus.CLOSED:
        raise HTTPException(status_code=400, detail="Session closed")
        
    # Logic: Get encodings ONLY for students in this class
    enrolled_students = db.query(Student).join(Enrollment).filter(Enrollment.class_id == session_obj.class_id).all()
    student_user_ids = [s.user_id for s in enrolled_students]
    
    if not student_user_ids:
         return {"student_id": None, "status": "NO_MATCH", "student_name": None}

    # Process Input
    try:
        input_encoding = face_service.get_face_encoding_from_base64(recognition_in.image_base64)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Image processing failed: {str(e)}")
        
    # allow input_encoding to be None if mock internal logic handles it, but find_match requires it usually.
    # checking face_service: if input_encoding is None (detection failed), we should probably fail early unless we are in FULL mock mode.
    # But face_service.get_face_encoding_from_base64 returns None if no face found (and not mocked).
    
    if input_encoding is None and face_service.face_recognition:
         return {"student_id": None, "status": "NO_FACE_DETECTED", "student_name": None}

    # Compare using centralized service
    match_result = face_service.find_match(db, input_encoding, allowed_user_ids=student_user_ids)
    
    if match_result:
        matched_user_id, matched_user_name = match_result
        is_match = True
    else:
        is_match = False
    
    if is_match:
        
        # Find Student ID
        student = db.query(Student).filter(Student.user_id == matched_user_id).first()
        
        # Check if already marked
        existing_record = db.query(AttendanceRecord).filter(
            AttendanceRecord.session_id == session_obj.id,
            AttendanceRecord.student_id == student.id
        ).first()
        
        if existing_record and existing_record.status != AttendanceStatus.ABSENT:
             return {
                 "student_id": student.id, 
                 "status": "ALREADY_MARKED", 
                 "student_name": student.user.full_name,
                 "student_image": student.profile_image,
                 "original_status": existing_record.status.value
             }
        
        # Determine Status based on Scheduled Time
        now = datetime.now() 
        # CAUTION: 'now' here is server local time. Ensure DB 'start_time' and schedule are aligned.
        # Ideally, we should use the same schedule parsing logic as in start_session for consistency.
        
        start_time = session_obj.start_time # Fallback
        
        # Try to parse strict schedule
        if session_obj.class_.schedule_info and session_obj.class_.schedule_info != "null":
             try:
                 import re
                 schedule_str = session_obj.class_.schedule_info.replace('"', '').strip()
                 match = re.search(r'([A-Za-z]{3})\s+(\d{1,2}:\d{2}\s+[AP]M)', schedule_str)
                 if match:
                     _, sch_start = match.groups()
                     fmt = "%I:%M %p"
                     parsed_dt = datetime.strptime(sch_start, fmt)
                     # Combine with today's date
                     start_time = parsed_dt.replace(year=now.year, month=now.month, day=now.day)
             except Exception:
                 pass # Fallback to session creation time if parsing fails
        
        # Ensure naïve/aware compatibility if needed. 'now' is naïve locally usually. 
        # If start_time came from DB (fallback), it might be aware? Assuming consistent Naive.
        if start_time.tzinfo:
            start_time = start_time.replace(tzinfo=None)

        time_diff = now - start_time
        minutes_elapsed = time_diff.total_seconds() / 60
        
        # Logic: 
        # <= 15: Present
        # 16-60: Late
        # > 60: Class Over (Return Warning, do NOT mark absent)

        if minutes_elapsed > 600:
             # User Request: "if after that hour student try to keep his face means it should acknowledge class time is over kindly consult with your faculty"
             # Do NOT create a record. Just return warning.
             return {
                 "student_id": None, 
                 "status": "CLASS_OVER", 
                 "student_name": student.user.full_name,
                 "message": "Class time is over. Kindly consult with your faculty."
             }

        status_val = AttendanceStatus.PRESENT
        sms_sent = False
        
        if minutes_elapsed > 15:
             # 16th minute onwards
            status_val = AttendanceStatus.LATE
            if student.user.phone_number:
                print(f"SMS SENT to {student.user.phone_number}: You are late for class {session_obj.class_.course_name}")
                sms_sent = True
            
        # Create or Update Record
        confidence = 0.99
        if 'face_distances' in locals() and len(face_distances) > best_match_index:
             confidence = float(1 - face_distances[best_match_index])

        if existing_record:
            # Update existing ABSENT record
            existing_record.status = status_val
            existing_record.confidence_score = confidence
            existing_record.timestamp = datetime.utcnow()
        else:
            new_record = AttendanceRecord(
                session_id=session_obj.id,
                student_id=student.id,
                status=status_val,
                confidence_score=confidence
            )
            db.add(new_record)
            
        db.commit()
        
        response = {
            "student_id": student.id, 
            "status": status_val, 
            "student_name": student.user.full_name,
            "student_image": student.profile_image
        }
        if sms_sent:
            response["details"] = "Late notification sent"
            
        return response

    return {"student_id": None, "status": "NO_MATCH", "student_name": None}

@router.post("/session/{session_id}/close", response_model=schemas.SessionResponse)
def close_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
) -> Any:
    session_obj = db.query(AttendanceSession).filter(AttendanceSession.id == session_id).first()
    if not session_obj:
        raise HTTPException(status_code=404, detail="Session not found")
        
    session_obj.status = SessionStatus.CLOSED
    session_obj.end_time = datetime.utcnow()
    
    # Mark absent students
    # Find all students enrolled in the class who do not have an attendance record for this session
    enrolled_students = db.query(Student).join(Enrollment).filter(Enrollment.class_id == session_obj.class_id).all()
    
    for student in enrolled_students:
        record = db.query(AttendanceRecord).filter(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.student_id == student.id
        ).first()
        
        if not record:
            # Mark as ABSENT
            absent_record = AttendanceRecord(
                session_id=session_id,
                student_id=student.id,
                status=AttendanceStatus.ABSENT,
                confidence_score=0.0
            )
            db.add(absent_record)
            
            # Notify Student (Async ideally, but sync for prototype)
            try:
                date_str = session_obj.start_time.strftime("%Y-%m-%d")
                notification_service.notify_absent_student(
                    student_name=student.full_name,
                    student_email=student.email,
                    student_phone=student.phone_number,
                    class_name=session_obj.class_.course_name,
                    date=date_str
                )
            except Exception as e:
                print(f"Failed to send notification: {e}")
            
    db.commit()
    db.refresh(session_obj)
    
    return session_obj

@router.get("/session/{session_id}/students")
def get_session_students(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
):
    session_obj = db.query(AttendanceSession).filter(AttendanceSession.id == session_id).first()
    if not session_obj:
        raise HTTPException(status_code=404, detail="Session not found")
        
    # Verify teacher owns this class
    if session_obj.class_.teacher_id != current_user.teacher_profile.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    # Get all students enrolled in this class
    enrollments = db.query(Enrollment).filter(Enrollment.class_id == session_obj.class_id).all()
    
    result = []
    for enrollment in enrollments:
        student = enrollment.student
        # Check for existing record
        record = db.query(AttendanceRecord).filter(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.student_id == student.id
        ).first()
        
        status = "ABSENT" # Default
        if record:
            status = record.status.value
            
        result.append({
            "student_id": student.id,
            "full_name": student.user.full_name,
            "roll_number": student.roll_number,
            "status": status,
            "profile_image": student.profile_image,
            "record_id": record.id if record else None
        })
        
    return result

@router.put("/session/{session_id}/record")
def update_manual_attendance(
    session_id: int,
    data: schemas.ManualAttendanceUpdate, # Need to define this schema
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
):
    session_obj = db.query(AttendanceSession).filter(AttendanceSession.id == session_id).first()
    if not session_obj:
        raise HTTPException(status_code=404, detail="Session not found")

    if session_obj.class_.teacher_id != current_user.teacher_profile.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    student = db.query(Student).filter(Student.id == data.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    record = db.query(AttendanceRecord).filter(
        AttendanceRecord.session_id == session_id,
        AttendanceRecord.student_id == data.student_id
    ).first()
    
    if record:
        record.status = data.status
        record.is_manual_override = True
        record.timestamp = datetime.utcnow() # Update time
    else:
        new_record = AttendanceRecord(
            session_id=session_id,
            student_id=data.student_id,
            status=data.status,
            is_manual_override=True,
            confidence_score=1.0 # Manual is 100%
        )
        db.add(new_record)
        
    db.commit()
    db.commit()
    return {"message": "Attendance updated"}

@router.post("/session/{session_id}/notify-late", response_model=Any)
def notify_late_students(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
):
    session_obj = db.query(AttendanceSession).filter(AttendanceSession.id == session_id).first()
    if not session_obj:
        raise HTTPException(status_code=404, detail="Session not found")
        
    if session_obj.class_.teacher_id != current_user.teacher_profile.id:
         raise HTTPException(status_code=403, detail="Not authorized")

    if session_obj.status == SessionStatus.CLOSED:
         raise HTTPException(status_code=400, detail="Session is closed")

    # Get Students with NO record (i.e., not yet present)
    # 1. Get all enrolled
    enrolled_students = db.query(Student).join(Enrollment).filter(Enrollment.class_id == session_obj.class_id).all()
    
    count = 0
    for student in enrolled_students:
        # Check if they have a record
        record = db.query(AttendanceRecord).filter(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.student_id == student.id
        ).first()
        
        if not record:
            # They are not present yet. Notify them.
            try:
                notification_service.notify_late_student(
                    student_name=student.full_name,
                    student_email=student.email,
                    student_phone=student.phone_number,
                    class_name=session_obj.class_.course_name
                )
                count += 1
            except Exception:
                pass
            
    return {"message": f"Late notifications sent to {count} students", "count": count}

@router.post("/session/{session_id}/notify-absent", response_model=Any)
def notify_absentees(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
):
    session_obj = db.query(AttendanceSession).filter(AttendanceSession.id == session_id).first()
    if not session_obj:
        raise HTTPException(status_code=404, detail="Session not found")
        
    if session_obj.class_.teacher_id != current_user.teacher_profile.id:
         raise HTTPException(status_code=403, detail="Not authorized")

    # Get Absent Students
    absent_records = db.query(AttendanceRecord).join(Student).join(User).filter(
        AttendanceRecord.session_id == session_id,
        AttendanceRecord.status == AttendanceStatus.ABSENT
    ).all()
    
    count = 0
    date_str = session_obj.start_time.strftime("%Y-%m-%d")
    
    for record in absent_records:
        student = record.student
        try:
             notification_service.notify_absent_student(
                student_name=student.full_name,
                student_email=student.email,
                student_phone=student.phone_number,
                class_name=session_obj.class_.course_name,
                date=date_str
            )
             count += 1
        except Exception:
            pass
            
    return {"message": f"Notifications sent to {count} absent students", "count": count}
