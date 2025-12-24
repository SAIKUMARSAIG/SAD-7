from sqlalchemy import text
from backend.app.db.session import SessionLocal

def migrate_passwords():
    db = SessionLocal()
    try:
        print("Migrating schema: Adding password column to roles...")
        
        # 1. Add Columns (using raw SQL for safety across potential db variations)
        # We use standard SQL syntax. 
        tables = ["admins", "students", "teachers"]
        
        for table in tables:
            try:
                # Check if column exists (naive check by trying to add it)
                # Or just TRY to add it and ignore error if exists
                print(f"Altering table {table}...")
                db.execute(text(f"ALTER TABLE {table} ADD COLUMN password VARCHAR(255)"))
                print(f"  Added password column to {table}")
            except Exception as e:
                print(f"  Column might already exist or error: {e}")
                db.rollback() 

        db.commit()

        # 2. Populate Passwords
        # Logic: Set password = phone_number if password is NULL
        print("Populating passwords from phone numbers...")
        
        for table in tables:
            # We assume phone_number holds the password as per "add phn numbers are their passwords"
            sql = f"UPDATE {table} SET password = phone_number WHERE password IS NULL AND phone_number IS NOT NULL"
            result = db.execute(text(sql))
            print(f"  Updated {result.rowcount} rows in {table}")
            
        db.commit()
        print("Migration complete!")

    except Exception as e:
        print(f"Migration failed: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    migrate_passwords()
