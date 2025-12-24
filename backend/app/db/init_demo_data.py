from sqlalchemy.orm import Session
from backend.app.db.session import SessionLocal
from backend.app.models.models import User, Role, Teacher, Class, Student, Enrollment, FaceEncoding
from backend.app.core.security import get_password_hash
import pickle
import numpy as np

def init_demo_data():
    db = SessionLocal()
    try:
        # 1. Create Teacher User
        teacher_role = db.query(Role).filter(Role.name == "teacher").first()
        if not teacher_role:
            print("Roles not initialized. Run init_db first.")
            return

        teacher_user = db.query(User).filter(User.email == "teacher@example.com").first()
        if not teacher_user:
            teacher_user = User(
                email="teacher@example.com",
                hashed_password=get_password_hash("password"),
                full_name="Prof. Alan Turing",
                role_id=teacher_role.id
            )
            db.add(teacher_user)
            db.commit()
            db.refresh(teacher_user)
            
            # Create Teacher Profile
            teacher_profile = Teacher(user_id=teacher_user.id, department="CS")
            db.add(teacher_profile)
            db.commit()
            print("Created Demo Teacher: teacher@example.com / password")
        
        # 2. Create Class
        teacher_profile = db.query(Teacher).filter(Teacher.user_id == teacher_user.id).first()
        existing_class = db.query(Class).filter(Class.course_name == "CS101").first()
        if not existing_class:
            cs_class = Class(
                course_name="CS101",
                course_code="CS101",
                teacher_id=teacher_profile.id,
                schedule_info="Mon 10:00 AM"
            )
            db.add(cs_class)
            db.commit()
            print("Created Demo Class: CS101")
            
        # 3. Create Demo Student (Target for Face Reco)
        student_role = db.query(Role).filter(Role.name == "student").first()
        student_user = db.query(User).filter(User.email == "student@example.com").first()
        if not student_user:
            student_user = User(
                email="student@example.com",
                hashed_password=get_password_hash("password"),
                full_name="John Doe",
                role_id=student_role.id
            )
            db.add(student_user)
            db.commit()
            db.refresh(student_user)
            
            student_profile = Student(user_id=student_user.id, roll_number="CS2025001")
            db.add(student_profile)
            db.commit()
            print("Created Demo Student: John Doe")

            # Enroll Student in Class
            cs_class = db.query(Class).filter(Class.course_name == "CS101").first()
            existing_enrollment = db.query(Enrollment).filter(
                Enrollment.student_id == student_profile.id,
                Enrollment.class_id == cs_class.id
            ).first()
            
            if not existing_enrollment:
                enrollment = Enrollment(student_id=student_profile.id, class_id=cs_class.id)
                db.add(enrollment)
                db.commit()
                print("Enrolled John Doe in CS101")
            
            # Create Dummy Encoding for Student (to allow recognition matching)
            existing_encoding = db.query(FaceEncoding).filter(FaceEncoding.user_id == student_user.id).first()
            if not existing_encoding:
                # Pickling a random 128-float vector
                dummy_encoding = np.random.rand(128)
                pickled_encoding = pickle.dumps(dummy_encoding)
                
                face_enc = FaceEncoding(user_id=student_user.id, encoding=pickled_encoding)
                db.add(face_enc)
                db.commit()
                print("Created Dummy Face Encoding for John Doe")
            else:
                print("Face Encoding for John Doe already exists")

    except Exception as e:
        print(f"Error seeding demo data: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    init_demo_data()
