from backend.app.db.session import SessionLocal
from backend.app.models.models import Student, User, FaceEncoding

db = SessionLocal()
try:
    user = db.query(User).filter(User.email == "saketh@gmail.com").first()
    if user:
        print(f"Found user {user.id}")
        # Delete student profile
        student = db.query(Student).filter(Student.user_id == user.id).first()
        if student:
            print(f"Found student profile {student.id}")
            db.delete(student)
        
        # Delete encoding
        enc = db.query(FaceEncoding).filter(FaceEncoding.user_id == user.id).first()
        if enc:
             db.delete(enc)
             
        db.delete(user)
        db.commit()
        print("Deleted completely.")
    else:
        print("User not found")
except Exception as e:
    print(e)
    db.rollback()
finally:
    db.close()
