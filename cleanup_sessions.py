from backend.app.db.session import SessionLocal
from backend.app.models.models import AttendanceSession, AttendanceRecord
from sqlalchemy import func
import logging
import datetime
import traceback

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def cleanup_sessions():
    db = SessionLocal()
    try:
        logger.info("Starting session cleanup...")
        
        # Find groups of duplicate sessions
        # Using func.date generally works in MySQL
        dup_groups = db.query(
            AttendanceSession.class_id, 
            func.date(AttendanceSession.start_time).label('session_date'), 
            func.count(AttendanceSession.id)
        ).group_by(
            AttendanceSession.class_id, 
            func.date(AttendanceSession.start_time)
        ).having(
            func.count(AttendanceSession.id) > 1
        ).all()

        if not dup_groups:
            logger.info("No duplicate sessions found.")
            return

        logger.info(f"Found {len(dup_groups)} groups of duplicate sessions.")

        for class_id, session_date, count in dup_groups:
            logger.info(f"Processing Class {class_id} on {session_date} ({count} sessions)...")
            
            # Construct start and end of day
            start_of_day = datetime.datetime.combine(session_date, datetime.time.min)
            end_of_day = datetime.datetime.combine(session_date, datetime.time.max)
            
            # Get all sessions for this group, ordered by start time
            sessions = db.query(AttendanceSession).filter(
                AttendanceSession.class_id == class_id,
                AttendanceSession.start_time >= start_of_day,
                AttendanceSession.start_time <= end_of_day
            ).order_by(AttendanceSession.start_time).all()
            
            if not sessions:
                logger.warning(f"  No sessions found for Class {class_id} on {session_date} between {start_of_day} and {end_of_day}.")
                continue
                
            # Keep the first one
            primary_session = sessions[0]
            duplicates = sessions[1:]
            
            logger.info(f"  Keeping Session ID: {primary_session.id} (Start: {primary_session.start_time})")
            
            for dup_session in duplicates:
                logger.info(f"  Processing Duplicate Session ID: {dup_session.id} (Start: {dup_session.start_time})")
                
                # Get records from duplicate session
                records = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == dup_session.id).all()
                
                for record in records:
                    # Check if student already has a record in the primary session
                    existing_record = db.query(AttendanceRecord).filter(
                        AttendanceRecord.session_id == primary_session.id,
                        AttendanceRecord.student_id == record.student_id
                    ).first()
                    
                    if existing_record:
                        # Duplicate record for this student, delete it
                        logger.info(f"    - Student {record.student_id} already marked in primary session. Deleting duplicate record {record.id}.")
                        db.delete(record)
                    else:
                        # Move record to primary session
                        logger.info(f"    - Moving record {record.id} (Student {record.student_id}) to primary session.")
                        record.session_id = primary_session.id
                
                # Flush changes to records before deleting the session
                # This ensures FKs are updated/deleted so SQLAlchemy doesn't try to set them to NULL
                db.flush()
                
                # Delete the duplicate session
                logger.info(f"  Deleting Duplicate Session {dup_session.id}...")
                db.delete(dup_session)
                db.flush() # Flush the delete as well
                
            db.commit()
            logger.info("  Cleanup for this group complete.")

    except Exception as e:
        logger.error(f"Error during cleanup: {e}")
        logger.error(traceback.format_exc())
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    cleanup_sessions()
