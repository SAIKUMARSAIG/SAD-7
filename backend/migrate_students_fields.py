from sqlalchemy import text
from backend.app.db.session import engine

def migrate():
    print("Migrating students table fields...")
    with engine.connect() as conn:
        try:
            # Check for full_name
            result = conn.execute(text("SHOW COLUMNS FROM students LIKE 'full_name'"))
            if not result.fetchone():
                print("Adding full_name...")
                conn.execute(text("ALTER TABLE students ADD COLUMN full_name VARCHAR(100)"))
            
            # Check for email
            result = conn.execute(text("SHOW COLUMNS FROM students LIKE 'email'"))
            if not result.fetchone():
                print("Adding email...")
                conn.execute(text("ALTER TABLE students ADD COLUMN email VARCHAR(255)"))

            # Check for phone_number
            result = conn.execute(text("SHOW COLUMNS FROM students LIKE 'phone_number'"))
            if not result.fetchone():
                print("Adding phone_number...")
                conn.execute(text("ALTER TABLE students ADD COLUMN phone_number VARCHAR(20)"))

            conn.commit()
            print("Migration successful!")
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
