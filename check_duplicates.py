from backend.app.db.session import SessionLocal
from backend.app.models.models import AttendanceRecord, Enrollment, Student, AttendanceSession, User, FaceEncoding, Class
from sqlalchemy import func

def check_duplicates():
    db = SessionLocal()
    try:
        # Check for duplicate AttendanceRecords (same student in same session)
        print("Checking for duplicate Attendance Records...")
        duplicates = db.query(
            AttendanceRecord.student_id, 
            AttendanceRecord.session_id, 
            func.count(AttendanceRecord.id)
        ).group_by(
            AttendanceRecord.student_id, 
            AttendanceRecord.session_id
        ).having(
            func.count(AttendanceRecord.id) > 1
        ).all()

        if duplicates:
            print(f"Found {len(duplicates)} sets of duplicate attendance records.")
            for student_id, session_id, count in duplicates:
                print(f" - Student {student_id} in Session {session_id}: {count} records")
        else:
            print("No duplicate attendance records found.")

        # Check for duplicate Enrollments (same student in same class)
        print("\nChecking for duplicate Enrollments...")
        dup_enrollments = db.query(
            Enrollment.student_id,
            Enrollment.class_id,
            func.count(Enrollment.id)
        ).group_by(
            Enrollment.student_id,
            Enrollment.class_id
        ).having(
            func.count(Enrollment.id) > 1
        ).all()
        
        if dup_enrollments:
            print(f"Found {len(dup_enrollments)} sets of duplicate enrollments.")
            for student_id, class_id, count in dup_enrollments:
                print(f" - Student {student_id} in Class {class_id}: {count} records")
        else:
            print("No duplicate enrollments found.")
            
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

def check_more_duplicates():
    db = SessionLocal()
    try:
        # Check for duplicate Users (same email)
        print("\nChecking for duplicate Users (email)...")
        dup_users = db.query(User.email, func.count(User.id)).group_by(User.email).having(func.count(User.id) > 1).all()
        if dup_users:
            print(f"Found {len(dup_users)} sets of duplicate users.")
            for email, count in dup_users:
                print(f" - Email {email}: {count} records")
        else:
            print("No duplicate users found.")

        # Check for duplicate Students (same roll_number)
        print("\nChecking for duplicate Students (roll_number)...")
        dup_students = db.query(Student.roll_number, func.count(Student.id)).group_by(Student.roll_number).having(func.count(Student.id) > 1).all()
        if dup_students:
            print(f"Found {len(dup_students)} sets of duplicate students.")
            for roll, count in dup_students:
                print(f" - Roll {roll}: {count} records")
        else:
            print("No duplicate students found.")

        # Check for duplicate FaceEncodings (same user_id)
        print("\nChecking for duplicate FaceEncodings (user_id)...")
        dup_encodings = db.query(FaceEncoding.user_id, func.count(FaceEncoding.id)).group_by(FaceEncoding.user_id).having(func.count(FaceEncoding.id) > 1).all()
        if dup_encodings:
            print(f"Found {len(dup_encodings)} sets of duplicate face encodings.")
            for uid, count in dup_encodings:
                print(f" - UserID {uid}: {count} records")
        else:
            print("No duplicate face encodings found.")

        # Check for duplicate Classes (same course_code)
        print("\nChecking for duplicate Classes (course_code)...")
        dup_classes = db.query(Class.course_code, func.count(Class.id)).group_by(Class.course_code).having(func.count(Class.id) > 1).all()
        if dup_classes:
            print(f"Found {len(dup_classes)} sets of duplicate classes.")
            for code, count in dup_classes:
                print(f" - Course Code {code}: {count} records")
        else:
            print("No duplicate classes found.")
            
        # Check for duplicate AttendanceSessions (same class, same day)
        # Note: We need to cast start_time to date to group by day
        print("\nChecking for duplicate AttendanceSessions (same class, same day)...")
        # For MySQL, use func.date(AttendanceSession.start_time)
        dup_sessions = db.query(
            AttendanceSession.class_id, 
            func.date(AttendanceSession.start_time), 
            func.count(AttendanceSession.id)
        ).group_by(
            AttendanceSession.class_id, 
            func.date(AttendanceSession.start_time)
        ).having(
            func.count(AttendanceSession.id) > 1
        ).all()
        
        if dup_sessions:
            print(f"Found {len(dup_sessions)} sets of duplicate sessions.")
            for class_id, date, count in dup_sessions:
                print(f"\n--- Class {class_id} on {date}: {count} sessions ---")
                # Get the actual sessions
                sessions = db.query(AttendanceSession).filter(
                    AttendanceSession.class_id == class_id,
                    func.date(AttendanceSession.start_time) == date
                ).order_by(AttendanceSession.start_time).all()
                
                for s in sessions:
                    rec_count = db.query(func.count(AttendanceRecord.id)).filter(AttendanceRecord.session_id == s.id).scalar()
                    print(f"   Session ID: {s.id}, Start: {s.start_time}, Status: {s.status}, Records: {rec_count}")
        else:
            print("No duplicate sessions found.")

    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_duplicates()
    check_more_duplicates()
