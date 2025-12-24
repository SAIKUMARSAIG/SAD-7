from sqlalchemy import text
from backend.app.db.session import engine

def migrate():
    print("Migrating teachers table...")
    with engine.connect() as conn:
        try:
            # Check if column exists
            # MySQL specific check
            result = conn.execute(text("SHOW COLUMNS FROM teachers LIKE 'full_name'"))
            if not result.fetchone():
                print("Adding full_name column...")
                conn.execute(text("ALTER TABLE teachers ADD COLUMN full_name VARCHAR(100)"))
            else:
                print("full_name column already exists.")

            result = conn.execute(text("SHOW COLUMNS FROM teachers LIKE 'phone_number'"))
            if not result.fetchone():
                print("Adding phone_number column...")
                conn.execute(text("ALTER TABLE teachers ADD COLUMN phone_number VARCHAR(20)"))
            else:
                print("phone_number column already exists.")
                
            conn.commit()
            print("Migration successful!")
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
