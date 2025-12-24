from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Form
from sqlalchemy.orm import Session
from backend.app.db.session import get_db
from backend.app.api import deps
from backend.app.models.models import User, Class, Teacher, Enrollment, Student, AttendanceSession, SessionStatus
from backend.app.schemas import schemas
import json

router = APIRouter()

@router.get("", response_model=List[schemas.ClassResponse])
def get_classes(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    classes = db.query(Class).all()
    return classes

@router.get("/my-classes", response_model=List[schemas.ClassResponse])
def get_my_classes(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_teacher),
):
    classes = db.query(Class).filter(Class.teacher_id == current_user.teacher_profile.id).all()
    return classes

@router.post("", response_model=schemas.ClassResponse)
def create_class(
    class_in: schemas.ClassCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    # Verify Teacher Exists
    teacher = db.query(Teacher).filter(Teacher.id == class_in.teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    # Check for existing course code
    if db.query(Class).filter(Class.course_code == class_in.course_code).first():
        raise HTTPException(status_code=400, detail=f"Course code '{class_in.course_code}' already exists")
        
    schedule_str = class_in.schedule_info
    # Flatten if it's a dict (legacy handling or mismatches)
    if isinstance(schedule_str, dict):
        import json
        schedule_str = json.dumps(schedule_str)
        
    new_class = Class(
        course_name=class_in.course_name,
        course_code=class_in.course_code,
        teacher_id=class_in.teacher_id,
        schedule_info=str(schedule_str) if schedule_str else None
    )
    db.add(new_class)
    db.commit()
    db.refresh(new_class)
    return new_class

@router.post("/{class_id}/enroll", response_model=schemas.EnrollmentResponse)
def enroll_student(
    class_id: int,
    enrollment_in: schemas.EnrollmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    student = db.query(Student).filter(Student.id == enrollment_in.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    class_obj = db.query(Class).filter(Class.id == class_id).first()
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
        
    enrollment = Enrollment(class_id=class_id, student_id=enrollment_in.student_id)
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return enrollment

@router.delete("/{class_id}", response_model=dict)
def delete_class(
    class_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    class_obj = db.query(Class).filter(Class.id == class_id).first()
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
        
    # Delete related enrollments first (if not cascading)
    # SQLAlchemy default relationship usually handles this or sets null, but being explicit is safer
    db.query(Enrollment).filter(Enrollment.class_id == class_id).delete()
    
    # Delete sessions
    db.query(AttendanceSession).filter(AttendanceSession.class_id == class_id).delete()
    
    db.delete(class_obj)
    db.commit()
    return {"message": "Class deleted successfully"}
@router.put("/{class_id}", response_model=schemas.ClassResponse)
def update_class(
    class_id: int,
    class_in: schemas.ClassCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    class_obj = db.query(Class).filter(Class.id == class_id).first()
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")

    teacher = db.query(Teacher).filter(Teacher.id == class_in.teacher_id).first()
    if not teacher:
         raise HTTPException(status_code=404, detail="Teacher not found")
         
    # Check for duplicate course code (excluding current class)
    existing_class = db.query(Class).filter(
        Class.course_code == class_in.course_code, 
        Class.id != class_id
    ).first()
    
    if existing_class:
        raise HTTPException(status_code=400, detail=f"Course code '{class_in.course_code}' already exists")

    schedule_str = class_in.schedule_info
    if isinstance(schedule_str, dict):
        import json
        schedule_str = json.dumps(schedule_str)

    class_obj.course_name = class_in.course_name
    class_obj.course_code = class_in.course_code
    class_obj.teacher_id = class_in.teacher_id
    class_obj.schedule_info = str(schedule_str) if schedule_str else None
    
    db.commit()
    db.refresh(class_obj)
    return class_obj
