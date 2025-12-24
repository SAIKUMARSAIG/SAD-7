from sqlalchemy import text
from backend.app.db.session import engine

def migrate():
    print("Migrating admins table...")
    with engine.connect() as conn:
        try:
            # Check if table exists
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS admins (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL UNIQUE,
                    position VARCHAR(100) DEFAULT 'System Administrator',
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """))
            print("Admins table created/verified.")
            conn.commit()
            print("Migration successful!")
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
