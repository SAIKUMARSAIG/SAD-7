from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.db.session import get_db
from backend.app.api import deps
from backend.app.models.models import User
from backend.app.schemas import schemas
from backend.app.core.security import get_password_hash

router = APIRouter()

@router.get("/me", response_model=schemas.UserResponse)
def read_user_me(
    current_user: User = Depends(deps.get_current_active_user),
):
    """
    Get current user.
    """
    return current_user

@router.put("/me", response_model=schemas.UserResponse)
def update_user_me(
    user_in: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    """
    Update own user profile.
    """
    # 1. Check Email Uniqueness if changing
    if user_in.email and user_in.email != current_user.email:
        existing_user = db.query(User).filter(User.email == user_in.email).first()
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")
        current_user.email = user_in.email
    
    # 2. Update Basic Fields
    if user_in.full_name:
        current_user.full_name = user_in.full_name
    
    if user_in.phone_number:
        current_user.phone_number = user_in.phone_number
        
    # 3. Update Password if provided
    if user_in.password:
        current_user.hashed_password = get_password_hash(user_in.password)
        
    # 4. Sync Denormalized Fields for all profiles
    profiles = [current_user.teacher_profile, current_user.student_profile, current_user.admin_profile]
    
    for profile in profiles:
        if profile:
            if user_in.full_name:
                profile.full_name = user_in.full_name
            if user_in.email:
                profile.email = user_in.email
            if user_in.phone_number:
                profile.phone_number = user_in.phone_number
            
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user

from fastapi import File, UploadFile
import os
import shutil
import uuid

@router.post("/me/image", response_model=schemas.UserResponse)
def upload_profile_image(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    """
    Upload profile image.
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Create static/images directory if not exists
    static_images_dir = os.path.join("backend", "static", "images")
    if not os.path.exists(static_images_dir):
        os.makedirs(static_images_dir)
        
    # Generate unique filename
    file_ext = os.path.splitext(file.filename)[1]
    filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(static_images_dir, filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Update user profile image path (relative to backend URL)
    # Storing as "static/images/filename"
    image_url = f"static/images/{filename}"
    current_user.profile_image = image_url
    
    # Sync to sub-profiles
    if current_user.admin_profile:
        current_user.admin_profile.profile_image = image_url
        
    if current_user.teacher_profile:
        current_user.teacher_profile.profile_image = image_url
        
    if current_user.student_profile:
        current_user.student_profile.profile_image = image_url
    
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user
