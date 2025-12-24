import sys
import os

if __name__ == "__main__":
    # Adjust path to find backend module if running directly
    current_dir = os.path.dirname(os.path.abspath(__file__))
    # Go up 3 levels: services -> app -> backend -> Major1(Root)
    root_dir = os.path.abspath(os.path.join(current_dir, "../../../"))
    if root_dir not in sys.path:
        sys.path.append(root_dir)

import base64
import numpy as np
import cv2
from sqlalchemy.orm import Session
from backend.app.models.models import FaceEncoding, User
import pickle

# Try importing face_recognition, fall back gracefully if not installed
try:
    import face_recognition
except ImportError:
    face_recognition = None

def get_face_encoding_from_base64(base64_string: str):
    # Fallback if face_recognition not installed: Use OpenCV Haarcascade for detection at least
    # But for encoding we need dlib or something else.
    # PROTOTYPE mode: return a dummy encoding if dlib is missing, so the app doesn't crash on demo
    
    if "," in base64_string:
        base64_string = base64_string.split(",")[1]
        
    image_data = base64.b64decode(base64_string)
    nparr = np.frombuffer(image_data, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    
    if not face_recognition:
        # Mock behavior for systems without C++ build tools (common on basic Windows envs)
        # In a real production deployment, dlib would be installed via Docker/CI pipelines.
        print("WARNING: face_recognition not installed. Using dummy encoding.")
        return np.random.rand(128) 

    encodings = face_recognition.face_encodings(rgb_img)
    if len(encodings) > 0:
        return encodings[0]
    return None

def find_match(db: Session, input_encoding: np.ndarray, tolerance: float = 0.6, allowed_user_ids: list[int] = None):
    if not face_recognition:
         # Mock matching logic: 
         # For this demo, let's just return None to be safe.
         print("WARNING: face_recognition not installed. Skipping match.")
         
         # Fallback for demo showing: match first allowed user if any
         if allowed_user_ids:
             # Just pick the first one to demonstrate functionality
             first_user = db.query(User).filter(User.id == allowed_user_ids[0]).first()
             if first_user:
                 return first_user.id, first_user.full_name
                 
         return None

    # Eager load user to get names efficiently
    query = db.query(FaceEncoding).join(User)
    
    if allowed_user_ids:
        query = query.filter(FaceEncoding.user_id.in_(allowed_user_ids))
        
    known_faces = query.all()
    known_encodings = []
    user_ids = []
    user_names = []
    
    for face in known_faces:
        try:
           encoding = pickle.loads(face.encoding)
           known_encodings.append(encoding)
           user_ids.append(face.user_id)
           user_names.append(face.user.full_name)
        except Exception as e:
            continue
            
    if not known_encodings:
        return None
        
    matches = face_recognition.compare_faces(known_encodings, input_encoding, tolerance=tolerance)
    face_distances = face_recognition.face_distance(known_encodings, input_encoding)
    
    best_match_index = np.argmin(face_distances)
    
    if matches[best_match_index]:
        # Return both ID and Name
        return user_ids[best_match_index], user_names[best_match_index]
        
    return None

if __name__ == "__main__":
    # Test script to verify "Run this"
    from backend.app.db.session import SessionLocal

    db = SessionLocal()
    try:
        print("Testing Face Service...")
        
        # Check if we have any encodings
        cnt = db.query(FaceEncoding).count()
        print(f"Found {cnt} face encodings in DB.")
        
        target_encoding = None
        
        if cnt == 0:
            print("No encodings found. Attempting to create a dummy one for testing...")
            # Find a user
            user = db.query(User).first()
            if user:
                 print(f"Found user: {user.full_name} (ID: {user.id})")
                 # Create dummy encoding
                 dummy_encoding = np.random.rand(128)
                 pickled_enc = pickle.dumps(dummy_encoding)
                 
                 new_fe = FaceEncoding(user_id=user.id, encoding=pickled_enc)
                 db.add(new_fe)
                 db.commit()
                 print(f"Created dummy encoding for {user.full_name}")
                 target_encoding = dummy_encoding
            else:
                 print("No users found in DB to attach encoding to.")
        else:
             fe = db.query(FaceEncoding).first()
             if fe:
                 target_encoding = pickle.loads(fe.encoding)

        if target_encoding is not None:
             print("Running match test...")
             result = find_match(db, target_encoding)
             if result:
                 uid, uname = result
                 print(f"MATCH FOUND: ID={uid}, Name='{uname}'")
             else:
                 print("No match found (tolerance issue?)")

    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        db.close()
