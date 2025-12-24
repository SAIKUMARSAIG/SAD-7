from backend.app.db.session import SessionLocal
from backend.app.models.models import User, Student, FaceEncoding, Enrollment, Class

db = SessionLocal()
try:
    users = db.query(User).all()
    print(f"Users: {len(users)}")
    for u in users:
        print(f" - {u.email} (Role: {u.role_id})")

    students = db.query(Student).all()
    print(f"Students: {len(students)}")
    for s in students:
        print(f" - {s.full_name} (Roll: {s.roll_number}) ID: {s.id}")

    encodings = db.query(FaceEncoding).all()
    print(f"FaceEncodings: {len(encodings)}")
    for e in encodings:
        print(f" - UserID: {e.user_id}")

    classes = db.query(Class).all()
    print(f"Classes: {len(classes)}")
    
    enrollments = db.query(Enrollment).all()
    print(f"Enrollments: {len(enrollments)}")

except Exception as e:
    print(e)
finally:
    db.close()
