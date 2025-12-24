from sqlalchemy import text
from backend.app.db.session import SessionLocal
from backend.app.models.models import User, Admin
from backend.app.core.security import get_password_hash

def ensure_root_admin():
    db = SessionLocal()
    try:
        email = "saigudipati9000@gmail.com"
        
        # 1. Check if User exists
        user = db.query(User).filter(User.email == email).first()
        if not user:
            print(f"Creating User {email}...")
            user = User(
                email=email,
                hashed_password=get_password_hash("9014090842@Sai"), # Explicit password
                full_name="Sai Gudipati",
                phone_number="9014090842",
                role_id=1, # Admin Role
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        else:
            print(f"User {email} already exists. Updating details...")
            # Update password/phone in case they are different
            user.hashed_password = get_password_hash("9014090842@Sai")
            user.full_name = "Sai Gudipati"
            user.phone_number = "9014090842"
            db.commit()
            
        # 2. Check if Admin Profile exists
        admin_profile = db.query(Admin).filter(Admin.user_id == user.id).first()
        if not admin_profile:
            print(f"Creating Admin Profile for {email}...")
            new_profile = Admin(
                user_id=user.id,
                full_name=user.full_name,
                email=user.email,
                phone_number=user.phone_number,
                position="System Owner"
            )
            db.add(new_profile)
            db.commit()
        else:
             print(f"Updating Admin Profile for {email}...")
             admin_profile.full_name = user.full_name
             admin_profile.email = user.email
             admin_profile.phone_number = user.phone_number
             db.commit()

        print("Strict Root Admin check complete.")

    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    ensure_root_admin()
