from sqlalchemy import text
from backend.app.db.session import engine

def migrate():
    print("Migrating teachers table for email...")
    with engine.connect() as conn:
        try:
            # Check if column exists
            result = conn.execute(text("SHOW COLUMNS FROM teachers LIKE 'email'"))
            if not result.fetchone():
                print("Adding email column...")
                conn.execute(text("ALTER TABLE teachers ADD COLUMN email VARCHAR(255)"))
            else:
                print("email column already exists.")
            
            conn.commit()
            print("Migration successful!")
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
