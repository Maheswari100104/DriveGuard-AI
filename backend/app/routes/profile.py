
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import DriverProfile


router = APIRouter()


# =========================================================
# REQUEST
# =========================================================

class ProfileRequest(BaseModel):
    user_id: int
    full_name: str
    age: int
    phone: str
    driving_experience: str
    vehicle: str = ""
    vehicle_registration: str = ""


# =========================================================
# SAVE RESPONSE
# =========================================================

class ProfileSaveResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    age: int
    phone: str
    driving_experience: str
    vehicle: str
    vehicle_registration: str
    message: str


# =========================================================
# GET RESPONSE
# =========================================================

class ProfileResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    age: int
    phone: str
    driving_experience: str
    vehicle: str
    vehicle_registration: str


# =========================================================
# CREATE / UPDATE DRIVER PROFILE
# =========================================================

@router.post("", response_model=ProfileSaveResponse)
def create_or_update_profile(
    request: ProfileRequest,
    db: Session = Depends(get_db),
):
    # Validate age
    if request.age < 18 or request.age > 100:
        raise HTTPException(
            status_code=400,
            detail="Age must be between 18 and 100.",
        )

    # Validate name
    full_name = request.full_name.strip()

    if not full_name:
        raise HTTPException(
            status_code=400,
            detail="Full name is required.",
        )

    # Validate phone
    phone = request.phone.strip()

    if not phone:
        raise HTTPException(
            status_code=400,
            detail="Phone number is required.",
        )

    # Validate driving experience
    driving_experience = request.driving_experience.strip()

    if not driving_experience:
        raise HTTPException(
            status_code=400,
            detail="Driving experience is required.",
        )

    # Clean vehicle fields
    vehicle = request.vehicle.strip()
    vehicle_registration = request.vehicle_registration.strip()

    # Find existing profile
    profile = (
        db.query(DriverProfile)
        .filter(DriverProfile.user_id == request.user_id)
        .first()
    )

    # Create a new profile or update the existing one
    if profile is None:
        profile = DriverProfile(
            user_id=request.user_id,
            full_name=full_name,
            age=request.age,
            phone=phone,
            driving_experience=driving_experience,
            vehicle=vehicle,
            vehicle_registration=vehicle_registration,
            driver_type="fleet",
        )

        db.add(profile)
        message = "Driver profile created successfully."

    else:
        profile.full_name = full_name
        profile.age = request.age
        profile.phone = phone
        profile.driving_experience = driving_experience
        profile.vehicle = vehicle
        profile.vehicle_registration = vehicle_registration

        message = "Driver profile updated successfully."

    # Save to database
    try:
        db.commit()
        db.refresh(profile)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save driver profile.",
        )

    return {
        "id": profile.id,
        "user_id": profile.user_id,
        "full_name": profile.full_name,
        "age": profile.age,
        "phone": profile.phone,
        "driving_experience": profile.driving_experience,
        "vehicle": profile.vehicle,
        "vehicle_registration": profile.vehicle_registration,
        "message": message,
    }


# =========================================================
# GET DRIVER PROFILE
# =========================================================

@router.get("/{user_id}", response_model=ProfileResponse)
def get_profile(
    user_id: int,
    db: Session = Depends(get_db),
):
    profile = (
        db.query(DriverProfile)
        .filter(DriverProfile.user_id == user_id)
        .first()
    )

    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="Driver profile has not been configured.",
        )

    return {
        "id": profile.id,
        "user_id": profile.user_id,
        "full_name": profile.full_name,
        "age": profile.age,
        "phone": profile.phone,
        "driving_experience": profile.driving_experience,
        "vehicle": profile.vehicle,
        "vehicle_registration": profile.vehicle_registration,
    }
