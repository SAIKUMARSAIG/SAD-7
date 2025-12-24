from sqlalchemy import text
from backend.app.db.session import engine, SessionLocal
from backend.app.models.models import User, Teacher
from backend.app.core.security import get_password_hash

def reset_teacher_passwords():
    """
    Reset all teacher passwords to their phone numbers.
    This ensures teachers can login with email=email, password=phone_number.
    """
    print("Resetting teacher passwords to phone numbers...")
    db = SessionLocal()
    try:
        # Get all teachers by joining Teacher and User tables
        teachers = db.query(User).join(Teacher, User.id == Teacher.user_id).all()
        
        updated_count = 0
        for teacher in teachers:
            if teacher.phone_number:
                teacher.hashed_password = get_password_hash(teacher.phone_number)
                updated_count += 1
                print(f"  Updated: {teacher.email} -> Password is now their phone number ({teacher.phone_number})")
            else:
                print(f"  Skipped: {teacher.email} (no phone number set)")
        
        db.commit()
        print(f"\nDone! Updated {updated_count} teacher(s).")
        
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    reset_teacher_passwords()
