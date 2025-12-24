from backend.app.db.session import SessionLocal
from backend.app.models.models import User, Role, RoleName
from backend.app.core.security import get_password_hash

def init_db():
    db = SessionLocal()
    try:
        # Check if roles exist
        admin_role = db.query(Role).filter(Role.name == "admin").first()
        if not admin_role:
            admin_role = Role(name="admin")
            db.add(admin_role)
            db.add(Role(name="teacher"))
            db.add(Role(name="student"))
            db.add(Role(name="guardian"))
            db.commit()
            db.refresh(admin_role)
            print("Roles created.")
        
        # Check if admin user exists
        admin = db.query(User).filter(User.email == "saigudipati9000@gmail.com").first()
        if not admin:
            # Check if old admin exists and remove (optional, but cleaner for dev)
            old_admin = db.query(User).filter(User.email == "admin@example.com").first()
            if old_admin:
                db.delete(old_admin)
                db.commit()

            admin = User(
                email="saigudipati9000@gmail.com",
                hashed_password=get_password_hash("9014090842@Sai"),
                full_name="Sai Gudipati",
                role_id=admin_role.id
            )
            db.add(admin)
            db.commit()
            print("Admin user created: saigudipati9000@gmail.com")
        else:
            print("Admin user already exists.")
            
    except Exception as e:
        print(f"Error seeding DB: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
