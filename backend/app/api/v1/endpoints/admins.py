from typing import List
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form
from sqlalchemy.orm import Session
from backend.app.db.session import get_db
from backend.app.api import deps
from backend.app.models.models import User, Admin, Role, AuditLog
from backend.app.schemas import schemas
from backend.app.core.security import get_password_hash

router = APIRouter()

@router.get("", response_model=List[schemas.UserResponse])
def get_admins(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    """
    Get all admins.
    """
    if current_user.email == "saigudipati9000@gmail.com":
        admins = db.query(User).join(Admin).all()
        return admins
    else:
        # Non-root admins can only see themselves (or nothing? User said "Cant able to see")
        # Let's return just themselves to be safe for display purposes if they accidentally get here,
        # or empty list. Returning self is safer for profile pages, but this is the "List" endpoint.
        # User requested strict separation.
        return [current_user]

@router.post("", response_model=schemas.UserResponse)
def create_admin(
    full_name: str = Form(...),
    email: str = Form(...),
    phone_number: str = Form(...),
    designation: str = Form(...),
    photo: UploadFile = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    """
    Create a new admin with profile photo.
    """
    # 0. Strict Access Control (Only saigudipati9000@gmail.com can create admins)
    if current_user.email != "saigudipati9000@gmail.com":
        raise HTTPException(status_code=403, detail="Only the Root Admin can create new administrators.")

    # Check if user exists
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    # Get Admin Role
    admin_role = db.query(Role).filter(Role.name == "admin").first()
    
    # Validations
    if not phone_number:
         raise HTTPException(status_code=400, detail="Phone number is required (used as password)")

    # Handle Photo Upload
    image_url = None
    if photo:
        import os
        import shutil
        import uuid
        
        static_images_dir = os.path.join("backend", "static", "images")
        if not os.path.exists(static_images_dir):
            os.makedirs(static_images_dir)
            
        file_ext = os.path.splitext(photo.filename)[1] or ".jpg"
        filename = f"{uuid.uuid4()}{file_ext}"
        file_path = os.path.join(static_images_dir, filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(photo.file, buffer)
            
        image_url = f"static/images/{filename}"

    # Enforce Password = Phone Number
    password_to_hash = phone_number

    # Create User
    new_user = User(
        email=email,
        hashed_password=get_password_hash(password_to_hash),
        full_name=full_name,
        phone_number=phone_number,
        role_id=admin_role.id,
        profile_image=image_url
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Create Admin Profile
    new_admin = Admin(
        user_id=new_user.id,
        position=designation or "System Administrator",
        full_name=full_name, # Sync
        email=email, # Sync
        phone_number=phone_number, # Sync
        password=phone_number # Sync password for reference
        # Admin model might not have profile_image, relying on User.profile_image
    )
    db.add(new_admin)
    db.commit()
    
    # Create Audit Log
    try:
        log = AuditLog(
            actor_user_id=current_user.id,
            action="Create Admin",
            details={
                "target": f"{new_admin.full_name} ({new_admin.email})",
                "email": new_admin.email,
                "role": "Admin",
                "designation": new_admin.position
            }
        )
        db.add(log)
        db.commit()
    except Exception as e:
        print(f"Failed to create audit log: {e}")

    return new_user

@router.delete("/{admin_id}")
def delete_admin(
    admin_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    """
    Delete an admin.
    """
    # Prevent deleting self
    if admin_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")

    admin_user = db.query(User).filter(User.id == admin_id).first()
    if not admin_user:
        raise HTTPException(status_code=404, detail="Admin not found")
        
    admin_email = admin_user.email
    admin_name = admin_user.full_name

    if admin_user.admin_profile:
        db.delete(admin_user.admin_profile)
        
    db.delete(admin_user)
    
    # Create Audit Log
    try:
        log = AuditLog(
            actor_user_id=current_user.id,
            action="Delete Admin",
            details={
                "target": f"{admin_name} ({admin_email})",
                "email": admin_email,
                "role": "Admin"
            }
        )
        db.add(log)
    except Exception as e:
        print(f"Failed to create audit log: {e}")
        
    db.commit()
    return {"message": "Admin deleted successfully"}

@router.get("/audit-logs", response_model=List[schemas.AuditLogResponse])
def get_audit_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_admin),
):
    """
    Get system audit logs.
    """
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(100).all()
    
    response = []
    for log in logs:
        # Determine actor details
        actor_name = log.user.full_name if log.user else "Unknown"
        # Determine role from user if available, else "System"
        actor_role = log.user.role.name.capitalize() if log.user and log.user.role else "System"
        
        # Parse details to find a meaningful target
        target = "System"
        if log.details and isinstance(log.details, dict):
            target = log.details.get("target") or log.details.get("email") or "System"
        elif log.details:
            target = str(log.details)
            
        status = "Success"
        # Logic to infer status if not explicitly stored (future improvement: add status col to DB)
        if "fail" in log.action.lower():
            status = "Failed"
            
        response.append({
            "id": log.id,
            "action": log.action,
            "actor_name": actor_name,
            "actor_role": actor_role,
            "target": target,
            "timestamp": log.timestamp,
            "status": status,
            "details": log.details
        })
        
    return response
