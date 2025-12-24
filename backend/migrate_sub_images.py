from sqlalchemy import text
from backend.app.db.session import engine

def migrate():
    print("Migrating profile_image columns to sub-tables...")
    tables = ["admins", "teachers", "students"]
    
    with engine.connect() as conn:
        try:
            for table in tables:
                # Check for profile_image
                result = conn.execute(text(f"SHOW COLUMNS FROM {table} LIKE 'profile_image'"))
                if not result.fetchone():
                    print(f"Adding profile_image to {table}...")
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN profile_image VARCHAR(255)"))
                else:
                    print(f"profile_image already exists in {table}")
            
            conn.commit()
            print("Migration successful!")
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
