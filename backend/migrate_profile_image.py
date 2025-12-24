from sqlalchemy import text
from backend.app.db.session import engine

def migrate():
    print("Migrating profile_image column...")
    with engine.connect() as conn:
        try:
            # Check if column exists
            result = conn.execute(text("SHOW COLUMNS FROM users LIKE 'profile_image'"))
            if not result.fetchone():
                print("Adding profile_image to users table...")
                conn.execute(text("ALTER TABLE users ADD COLUMN profile_image VARCHAR(255)"))
                conn.commit()
                print("Migration successful!")
            else:
                print("Column profile_image already exists.")
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
