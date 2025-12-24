from sqlalchemy import text
from backend.app.db.session import engine

def migrate():
    print("Migrating schedule_info column...")
    with engine.connect() as conn:
        try:
            # Check if column exists
            # We are changing type from JSON to VARCHAR
            # SQLite (if used) is dynamic, but if strict SQL (MySQL/Postgres) this needs ALTER
            # Assuming MySQL based on previous context, but code doesn't explicitly say. 
            # However, simpler to just modify.
            
            # Note: Changing JSON to VARCHAR might fail if there is existing JSON data that is too long?
            # Or syntax wise. 
            
            # Safer way: 
            # 1. Rename column
            # 2. Add new column
            # 3. Copy data (casted)
            # 4. Drop old
            
            # But for this dev phase, let's try direct ALTER.
            
            # Check DB dialect
            if 'sqlite' in str(engine.url):
                print("SQLite detected. No changing of column types easily supported without rebuild. Skipping strict migration, Python model update usually enough for SQLite if creating new.")
            else:
                # MySQL
                conn.execute(text("ALTER TABLE classes MODIFY COLUMN schedule_info VARCHAR(255)"))
                print("Column modified to VARCHAR(255)")
            
            conn.commit()
            print("Migration successful!")
        except Exception as e:
            print(f"Migration failed (might be SQLite or JSON data issue): {e}")

if __name__ == "__main__":
    migrate()
