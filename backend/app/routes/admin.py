from __future__ import annotations

import secrets
import string
from datetime import date

import bcrypt

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
)

from sqlalchemy.orm import Session

from app.database.database import get_db

from app.database.models import (
    User,
    AdminProfile,
    DriverProfile,
    DriverHealthRecord,
    TransportOrganization,
    Vehicle,
)
from app.services.security import hash_password


# =========================================================
# ROUTER
# =========================================================

router = APIRouter()


# =========================================================
# HELPERS
# =========================================================


def generate_temporary_password(
    length: int = 14,
) -> str:
    """
    Generate a temporary password for a fleet driver.
    """

    alphabet = (
        string.ascii_letters
        + string.digits
        + "!@#$%^&*"
    )

    return "".join(
        secrets.choice(alphabet)
        for _ in range(length)
    )


def verify_password_direct(
    password: str,
    password_hash: str,
) -> bool:
    """
    Verify a password directly with bcrypt.
    """

    try:

        password_bytes = password.encode("utf-8")

        hash_bytes = password_hash.encode("utf-8")

        return bcrypt.checkpw(
            password_bytes,
            hash_bytes,
        )

    except Exception:

        return False


# =========================================================
# ADMIN PROFILE COMPLETION
# =========================================================


def is_admin_profile_complete(
    profile: AdminProfile,
) -> bool:
    """
    Check whether the ADMIN DETAILS are complete.

    Transport organization details are handled
    separately.
    """

    full_name = (
        (profile.full_name or "").strip()
    )

    phone = (
        (profile.phone or "").strip()
    )

    address = (
        (profile.address or "").strip()
    )

    # -----------------------------------------------------
    # REQUIRED ADMIN DETAILS
    # -----------------------------------------------------

    if not full_name:
        return False

    if not phone:
        return False

    if not address:
        return False

    # -----------------------------------------------------
    # DEFAULT REGISTRATION PROFILE
    # -----------------------------------------------------

    if full_name.lower() == "fleet admin":
        return False

    return True


# =========================================================
# CHECK ADMIN ORGANIZATION
# =========================================================


def has_transport_organization(
    admin_user_id: int,
    db: Session,
) -> bool:
    """
    Check whether this administrator has created
    a transport organization.
    """

    organization = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.admin_user_id
            == admin_user_id
        )
        .first()
    )

    return organization is not None


# =========================================================
# GET ADMIN ORGANIZATION
# =========================================================


def get_admin_organization(
    admin_user_id: int,
    db: Session,
) -> TransportOrganization | None:
    """
    Return the transport organization owned
    by this administrator.
    """

    return (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.admin_user_id
            == admin_user_id
        )
        .first()
    )


# =========================================================
# SERIALIZE DRIVER
# =========================================================


def serialize_driver(
    user: User,
    profile: DriverProfile,
) -> dict:
    """
    Convert a driver database record into a
    frontend-safe object.
    """
    

    organization = getattr(
        profile,
        "organization",
        None,
    )
        # Use the assigned vehicle when the old fields are empty.
    assigned_vehicle = getattr(
        profile,
        "assigned_vehicle",
        None,
    )

    vehicle_name = (
        (profile.vehicle or "").strip()
        or (
            assigned_vehicle.vehicle_type
            if assigned_vehicle
            else ""
        )
    )

    vehicle_registration = (
        (profile.vehicle_registration or "").strip()
        or (
            assigned_vehicle.registration_number
            if assigned_vehicle
            else ""
        )
    )

    return {

        "id":
            profile.id,

        "user_id":
            user.id,

        # -------------------------------------------------
        # ADMIN / ORGANIZATION
        # -------------------------------------------------

        "admin_user_id": (
            organization.admin_user_id
            if organization
            else None
        ),

        "organization_id":
            profile.organization_id,

        # -------------------------------------------------
        # DRIVER ACCOUNT
        # -------------------------------------------------

        "email":
            user.email,

        "full_name":
            profile.full_name,

        "age":
            profile.age,

        "phone":
            profile.phone,

        "driving_experience":
            profile.driving_experience,

        # -------------------------------------------------
        # OLD VEHICLE FIELDS
        # -------------------------------------------------

               "vehicle":
            vehicle_name,

        "vehicle_registration":
            vehicle_registration,

        # -------------------------------------------------
        # LICENSE
        # -------------------------------------------------

        "license_valid_from": (
            profile.license_valid_from.isoformat()
            if profile.license_valid_from
            else None
        ),

        "license_expiry_date": (
            profile.license_expiry_date.isoformat()
            if profile.license_expiry_date
            else None
        ),

        # -------------------------------------------------
        # DRIVER TYPE
        # -------------------------------------------------

        "driver_type":
            profile.driver_type,

        "status":
            "active",

        # -------------------------------------------------
        # CREATED TIME
        # -------------------------------------------------

        "created_at": (
            profile.user.created_at.isoformat()
            if getattr(
                profile,
                "user",
                None,
            )
            and profile.user.created_at
            else None
        ),
    }


# =========================================================
# ADMIN REGISTRATION
# =========================================================


class AdminRegisterRequest(BaseModel):

    email: EmailStr

    password: str = Field(
        min_length=8,
        max_length=128,
    )


@router.post("/register")
def register_admin(
    request: AdminRegisterRequest,
    db: Session = Depends(get_db),
):
    """
    Register a new fleet administrator.

    Organization details are NOT created here.
    They are created separately after Admin Details.
    """

    # -----------------------------------------------------
    # NORMALIZE EMAIL
    # -----------------------------------------------------

    email = (
        str(request.email)
        .strip()
        .lower()
    )

    # -----------------------------------------------------
    # CHECK EXISTING ACCOUNT
    # -----------------------------------------------------

    existing_user = (
        db.query(User)
        .filter(
            User.email == email
        )
        .first()
    )

    if existing_user:

        raise HTTPException(
            status_code=409,
            detail=(
                "An account with this email "
                "already exists."
            ),
        )

    # -----------------------------------------------------
    # CREATE USER
    # -----------------------------------------------------

    user = User(
        email=email,
        password_hash=hash_password(
            request.password
        ),
    )

    db.add(user)

    try:

        db.flush()

        # -------------------------------------------------
        # CREATE EMPTY ADMIN PROFILE
        # -------------------------------------------------

        admin_profile = AdminProfile(

            user_id=user.id,

            full_name="Fleet Admin",

            # Kept for compatibility because the
            # existing database column is NOT NULL.
            #
            # It is no longer used as Admin Details.
            company_name="",

            phone="",

            address="",
        )

        db.add(admin_profile)

        db.commit()

        db.refresh(user)

        db.refresh(admin_profile)

    except Exception as exc:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to create the administrator "
                f"account: {exc}"
            ),
        )

    # -----------------------------------------------------
    # RETURN
    # -----------------------------------------------------

    return {

        "id":
            user.id,

        "email":
            user.email,

        "full_name":
            admin_profile.full_name,

        # Compatibility only
        "company_name":
            admin_profile.company_name,

        "phone":
            admin_profile.phone,

        "address":
            admin_profile.address,

        "profile_complete":
            False,

        "organization_complete":
            False,

        "message":
            "Dashboard Created Successfully",
    }


# =========================================================
# ADMIN LOGIN
# =========================================================


class AdminLoginRequest(BaseModel):

    email: EmailStr

    password: str = Field(
        min_length=1,
        max_length=128,
    )


@router.post("/login")
def login_admin(
    request: AdminLoginRequest,
    db: Session = Depends(get_db),
):
    """
    Authenticate a fleet administrator.
    """

    # -----------------------------------------------------
    # NORMALIZE EMAIL
    # -----------------------------------------------------

    email = (
        str(request.email)
        .strip()
        .lower()
    )

    # -----------------------------------------------------
    # FIND USER
    # -----------------------------------------------------

    user = (
        db.query(User)
        .filter(
            User.email == email
        )
        .first()
    )

    if not user:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    # -----------------------------------------------------
    # FIND ADMIN PROFILE
    # -----------------------------------------------------

    admin_profile = (
        db.query(AdminProfile)
        .filter(
            AdminProfile.user_id
            == user.id
        )
        .first()
    )

    if not admin_profile:

        raise HTTPException(
            status_code=403,
            detail=(
                "This account is not registered "
                "as a fleet administrator."
            ),
        )

    # -----------------------------------------------------
    # VERIFY PASSWORD
    # -----------------------------------------------------

    password_valid = verify_password_direct(
        request.password,
        user.password_hash,
    )

    if not password_valid:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    # -----------------------------------------------------
    # CHECK ADMIN DETAILS
    # -----------------------------------------------------

    profile_complete = (
        is_admin_profile_complete(
            admin_profile
        )
    )

    # -----------------------------------------------------
    # CHECK ORGANIZATION
    # -----------------------------------------------------

    organization_complete = (
        has_transport_organization(
            user.id,
            db,
        )
    )

    # -----------------------------------------------------
    # RETURN LOGIN RESULT
    # -----------------------------------------------------

    return {

        "message":
            "Admin login successful.",

        "id":
            user.id,

        "email":
            user.email,

        "full_name":
            admin_profile.full_name,

        # Compatibility only
        "company_name":
            admin_profile.company_name,

        "phone":
            admin_profile.phone,

        "address":
            admin_profile.address,

        "profile_complete":
            profile_complete,

        "organization_complete":
            organization_complete,

        "authentication_status":
            "verified",
    }


# =========================================================
# ADMIN FIND
# =========================================================


@router.get("/find")
def find_admin(
    email: str = Query(...),
    full_name: str = Query(...),
    db: Session = Depends(get_db),
):
    """
    Find an administrator using email and full name.
    """

    normalized_email = (
        email.strip().lower()
    )

    normalized_name = (
        full_name.strip().lower()
    )

    result = (
        db.query(
            User,
            AdminProfile,
        )
        .join(
            AdminProfile,
            AdminProfile.user_id
            == User.id,
        )
        .filter(
            User.email
            == normalized_email,
        )
        .first()
    )

    if not result:

        raise HTTPException(
            status_code=404,
            detail="Fleet Admin not found.",
        )

    user, admin_profile = result

    # -----------------------------------------------------
    # VERIFY NAME
    # -----------------------------------------------------

    if (
        admin_profile.full_name
        .strip()
        .lower()
        != normalized_name
    ):

        raise HTTPException(
            status_code=404,
            detail="Fleet Admin not found.",
        )

    # -----------------------------------------------------
    # ORGANIZATION STATUS
    # -----------------------------------------------------

    organization_complete = (
        has_transport_organization(
            user.id,
            db,
        )
    )

    # -----------------------------------------------------
    # RETURN
    # -----------------------------------------------------

    return {

        "id":
            user.id,

        "email":
            user.email,

        "full_name":
            admin_profile.full_name,

        # Compatibility only
        "company_name":
            admin_profile.company_name,

        "phone":
            admin_profile.phone,

        "address":
            admin_profile.address,

        "profile_complete":
            is_admin_profile_complete(
                admin_profile
            ),

        "organization_complete":
            organization_complete,
    }


# =========================================================
# ADMIN PROFILE
# =========================================================


@router.get("/profile/{user_id}")
def get_admin_profile(
    user_id: int,
    db: Session = Depends(get_db),
):
    """
    Get an administrator profile by user ID.
    """

    result = (
        db.query(
            User,
            AdminProfile,
        )
        .join(
            AdminProfile,
            AdminProfile.user_id
            == User.id,
        )
        .filter(
            User.id == user_id
        )
        .first()
    )

    if not result:

        raise HTTPException(
            status_code=404,
            detail="Admin profile not found.",
        )

    user, profile = result

    # -----------------------------------------------------
    # RETURN
    # -----------------------------------------------------

    return {

        "id":
            user.id,

        "email":
            user.email,

        "full_name":
            profile.full_name,

        # Compatibility only
        "company_name":
            profile.company_name,

        "phone":
            profile.phone,

        "address":
            profile.address,

        "profile_complete":
            is_admin_profile_complete(
                profile
            ),

        "organization_complete":
            has_transport_organization(
                user.id,
                db,
            ),
    }


# =========================================================
# UPDATE ADMIN PROFILE
# =========================================================


class AdminProfileUpdateRequest(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    phone: str = Field(
        min_length=5,
        max_length=30,
    )

    address: str = Field(
        min_length=2,
        max_length=500,
    )


@router.put("/profile/{user_id}")
def update_admin_profile(
    user_id: int,
    request: AdminProfileUpdateRequest,
    db: Session = Depends(get_db),
):
    """
    Update ADMIN DETAILS only.

    Organization information is handled separately
    by the transport module.
    """

    # -----------------------------------------------------
    # FIND USER
    # -----------------------------------------------------

    user = (
        db.query(User)
        .filter(
            User.id == user_id
        )
        .first()
    )

    if not user:

        raise HTTPException(
            status_code=404,
            detail="Admin account not found.",
        )

    # -----------------------------------------------------
    # FIND ADMIN PROFILE
    # -----------------------------------------------------

    profile = (
        db.query(AdminProfile)
        .filter(
            AdminProfile.user_id
            == user_id
        )
        .first()
    )

    if not profile:

        raise HTTPException(
            status_code=404,
            detail="Admin profile not found.",
        )

    # -----------------------------------------------------
    # CLEAN INPUT
    # -----------------------------------------------------

    full_name = (
        request.full_name.strip()
    )

    phone = (
        request.phone.strip()
    )

    address = (
        request.address.strip()
    )

    # -----------------------------------------------------
    # VALIDATE
    # -----------------------------------------------------

    if not full_name:

        raise HTTPException(
            status_code=400,
            detail="Full name is required.",
        )

    if not phone:

        raise HTTPException(
            status_code=400,
            detail="Phone number is required.",
        )

    if not address:

        raise HTTPException(
            status_code=400,
            detail="Address is required.",
        )

    # -----------------------------------------------------
    # UPDATE ADMIN DETAILS
    # -----------------------------------------------------

    profile.full_name = full_name

    profile.phone = phone

    profile.address = address

    # IMPORTANT:
    #
    # profile.company_name is intentionally NOT updated.
    #
    # Organization name is stored in:
    # transport_organizations.name

    try:

        db.commit()

        db.refresh(profile)

    except Exception as exc:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to update the admin profile: "
                f"{exc}"
            ),
        )

    # -----------------------------------------------------
    # CHECK COMPLETION
    # -----------------------------------------------------

    profile_complete = (
        is_admin_profile_complete(
            profile
        )
    )

    organization_complete = (
        has_transport_organization(
            user.id,
            db,
        )
    )

    # -----------------------------------------------------
    # RETURN UPDATED PROFILE
    # -----------------------------------------------------

    return {

        "message":
            "Admin profile updated successfully.",

        "id":
            user.id,

        "email":
            user.email,

        "full_name":
            profile.full_name,

        # Compatibility only
        "company_name":
            profile.company_name,

        "phone":
            profile.phone,

        "address":
            profile.address,

        "profile_complete":
            profile_complete,

        "organization_complete":
            organization_complete,

        "authentication_status":
            "verified",
    }


# =========================================================
# DRIVER REQUEST
# =========================================================


class AddDriverRequest(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    email: EmailStr

    age: int = Field(
        ge=18,
        le=100,
    )

    phone: str = Field(
        min_length=5,
        max_length=30,
    )

    driving_experience: str = Field(
        min_length=1,
        max_length=100,
    )

    vehicle: str = Field(
        min_length=1,
        max_length=150,
    )

    vehicle_registration: str = Field(
        min_length=1,
        max_length=50,
    )

    license_valid_from: date

    license_expiry_date: date
# =========================================================
# LINK EXISTING UNASSIGNED FLEET DRIVERS
# =========================================================

@router.post("/drivers/link-unassigned")
def link_unassigned_fleet_drivers(
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """
    One-time repair endpoint.

    Links existing fleet drivers that do not currently have
    an organization_id to the administrator's transport
    organization.

    Existing drivers already assigned to another organization
    are NOT changed.
    """

    # -----------------------------------------------------
    # VERIFY ADMIN
    # -----------------------------------------------------

    admin_exists = (
        db.query(AdminProfile)
        .filter(
            AdminProfile.user_id == admin_user_id
        )
        .first()
    )

    if not admin_exists:
        raise HTTPException(
            status_code=403,
            detail="Administrator profile not found.",
        )

    # -----------------------------------------------------
    # FIND ADMIN ORGANIZATION
    # -----------------------------------------------------

    organization = get_admin_organization(
        admin_user_id,
        db,
    )

    if not organization:
        raise HTTPException(
            status_code=400,
            detail=(
                "Transport organization not found. "
                "Please complete the organization details first."
            ),
        )

    # -----------------------------------------------------
    # FIND EXISTING UNASSIGNED FLEET DRIVERS
    # -----------------------------------------------------

    unassigned_drivers = (
        db.query(DriverProfile)
        .filter(
            DriverProfile.driver_type == "fleet",
            DriverProfile.organization_id.is_(None),
        )
        .all()
    )

    # -----------------------------------------------------
    # ASSIGN THEM TO THIS ORGANIZATION
    # -----------------------------------------------------

    linked_drivers = []

    for profile in unassigned_drivers:
        profile.organization_id = organization.id

        linked_drivers.append(
            {
                "driver_id": profile.id,
                "user_id": profile.user_id,
                "name": profile.full_name,
            }
        )

    # -----------------------------------------------------
    # SAVE
    # -----------------------------------------------------

    try:
        db.commit()

    except Exception as exc:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to link existing drivers: "
                f"{exc}"
            ),
        )

    # -----------------------------------------------------
    # RETURN
    # -----------------------------------------------------

    return {
        "message": (
            "Existing unassigned fleet drivers "
            "were linked successfully."
        ),
        "organization": {
            "id": organization.id,
            "name": organization.name,
            "organization_code": organization.organization_code,
        },
        "linked_count": len(linked_drivers),
        "drivers": linked_drivers,
    }


# =========================================================
# LIST FLEET DRIVERS
# =========================================================

# =========================================================
# LIST FLEET DRIVERS
# =========================================================


@router.get("/drivers")
def list_fleet_drivers(
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """
    Return only fleet drivers belonging to the
    transport organization owned by this administrator.
    """

    # -----------------------------------------------------
    # VERIFY ADMIN
    # -----------------------------------------------------

    admin_exists = (
        db.query(AdminProfile)
        .filter(
            AdminProfile.user_id
            == admin_user_id
        )
        .first()
    )

    if not admin_exists:

        raise HTTPException(
            status_code=403,
            detail="Administrator profile not found.",
        )

    # -----------------------------------------------------
    # FIND ADMIN ORGANIZATION
    # -----------------------------------------------------

    organization = (
        get_admin_organization(
            admin_user_id,
            db,
        )
    )

    if not organization:

        return {
            "count": 0,
            "drivers": [],
        }

    # -----------------------------------------------------
    # GET DRIVERS BELONGING TO ORGANIZATION
    # -----------------------------------------------------

    results = (
        db.query(
            User,
            DriverProfile,
        )
        .join(
            DriverProfile,
            DriverProfile.user_id
            == User.id,
        )
        .filter(
            DriverProfile.driver_type
            == "fleet",

            DriverProfile.organization_id
            == organization.id,
        )
        .order_by(
            DriverProfile.id.desc()
        )
        .all()
    )

    # -----------------------------------------------------
    # SERIALIZE
    # -----------------------------------------------------

    drivers = []

    for user, profile in results:

        drivers.append(
            serialize_driver(
                user,
                profile,
            )
        )

    return {

        "count":
            len(drivers),

        "drivers":
            drivers,
    }


# =========================================================
# ADD DRIVER
# =========================================================


@router.post("/drivers")
def add_fleet_driver(
    request: AddDriverRequest,
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """
    Create a new fleet driver and assign the driver
    to the administrator's transport organization.
    """

    # -----------------------------------------------------
    # VERIFY ADMIN
    # -----------------------------------------------------

    admin_exists = (
        db.query(AdminProfile)
        .filter(
            AdminProfile.user_id
            == admin_user_id
        )
        .first()
    )

    if not admin_exists:

        raise HTTPException(
            status_code=403,
            detail="Administrator profile not found.",
        )

    # -----------------------------------------------------
    # FIND ADMIN ORGANIZATION
    # -----------------------------------------------------

    organization = (
        get_admin_organization(
            admin_user_id,
            db,
        )
    )

    if not organization:

        raise HTTPException(
            status_code=400,
            detail=(
                "Please complete your transport "
                "organization details first."
            ),
        )

    # -----------------------------------------------------
    # VALIDATE LICENSE DATES
    # -----------------------------------------------------

    if (
        request.license_expiry_date
        <= request.license_valid_from
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "License expiry date must be after "
                "the valid-from date."
            ),
        )

    # -----------------------------------------------------
    # NORMALIZE EMAIL
    # -----------------------------------------------------

    email = (
        str(request.email)
        .strip()
        .lower()
    )

    # -----------------------------------------------------
    # CHECK EMAIL
    # -----------------------------------------------------

    existing_user = (
        db.query(User)
        .filter(
            User.email == email
        )
        .first()
    )

    if existing_user:

        raise HTTPException(
            status_code=409,
            detail=(
                "A driver account with this "
                "email already exists."
            ),
        )

    # -----------------------------------------------------
    # GENERATE TEMPORARY PASSWORD
    # -----------------------------------------------------

    temporary_password = (
        generate_temporary_password()
    )

    # -----------------------------------------------------
    # CREATE USER
    # -----------------------------------------------------

    user = User(

        email=email,

        password_hash=hash_password(
            temporary_password
        ),
    )

    db.add(user)

    try:

        db.flush()

        # -------------------------------------------------
        # CREATE DRIVER PROFILE
        # -------------------------------------------------

        profile = DriverProfile(

            user_id=user.id,

            # Driver belongs to Admin's organization
            organization_id=organization.id,

            full_name=(
                request.full_name.strip()
            ),

            age=request.age,

            phone=(
                request.phone.strip()
            ),

            driving_experience=(
                request.driving_experience.strip()
            ),

            vehicle=(
                request.vehicle.strip()
            ),

            vehicle_registration=(
                request.vehicle_registration
                .strip()
                .upper()
            ),

            license_valid_from=(
                request.license_valid_from
            ),

            license_expiry_date=(
                request.license_expiry_date
            ),

            driver_type="fleet",
        )

        db.add(profile)

        # -------------------------------------------------
        # COMMIT
        # -------------------------------------------------

        db.commit()

        db.refresh(user)

        db.refresh(profile)

    except Exception as exc:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to create the driver. "
                "No changes were saved. "
                f"{exc}"
            ),
        )

    # -----------------------------------------------------
    # RETURN
    # -----------------------------------------------------

    return {

        "message":
            "Driver added successfully.",

        "driver":
            serialize_driver(
                user,
                profile,
            ),

        "temporary_password":
            temporary_password,
    }


# =========================================================
# GET ONE DRIVER
# =========================================================


@router.get("/drivers/{driver_id}")
def get_fleet_driver(
    driver_id: int,
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """
    Get one fleet driver belonging to the
    administrator's transport organization.
    """

    # -----------------------------------------------------
    # FIND ADMIN ORGANIZATION
    # -----------------------------------------------------

    organization = (
        get_admin_organization(
            admin_user_id,
            db,
        )
    )

    if not organization:

        raise HTTPException(
            status_code=403,
            detail="Transport organization not found.",
        )

    # -----------------------------------------------------
    # FIND DRIVER
    # -----------------------------------------------------

    result = (
        db.query(
            User,
            DriverProfile,
        )
        .join(
            DriverProfile,
            DriverProfile.user_id
            == User.id,
        )
        .filter(

            DriverProfile.id
            == driver_id,

            DriverProfile.driver_type
            == "fleet",

            DriverProfile.organization_id
            == organization.id,
        )
        .first()
    )

    if not result:

        raise HTTPException(
            status_code=404,
            detail="Fleet driver not found.",
        )

    user, profile = result

    return {

        "driver":
            serialize_driver(
                user,
                profile,
            )
    }


# =========================================================
# DELETE DRIVER
# =========================================================


@router.delete("/drivers/{driver_id}")
def delete_fleet_driver(
    driver_id: int,
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """
    Delete a fleet driver belonging to the
    administrator's transport organization.
    """

    # -----------------------------------------------------
    # FIND ADMIN ORGANIZATION
    # -----------------------------------------------------

    organization = (
        get_admin_organization(
            admin_user_id,
            db,
        )
    )

    if not organization:

        raise HTTPException(
            status_code=403,
            detail="Transport organization not found.",
        )

    # -----------------------------------------------------
    # FIND DRIVER PROFILE
    # -----------------------------------------------------

    profile = (
        db.query(DriverProfile)
        .filter(

            DriverProfile.id
            == driver_id,

            DriverProfile.driver_type
            == "fleet",

            DriverProfile.organization_id
            == organization.id,
        )
        .first()
    )

    if not profile:

        raise HTTPException(
            status_code=404,
            detail="Fleet driver not found.",
        )

    # -----------------------------------------------------
    # FIND USER
    # -----------------------------------------------------

    user = (
        db.query(User)
        .filter(
            User.id == profile.user_id
        )
        .first()
    )

    if not user:

        raise HTTPException(
            status_code=404,
            detail="Driver user account not found.",
        )

    user_id = user.id

    # -----------------------------------------------------
    # DELETE
    # -----------------------------------------------------

    try:

        # Delete health records first
        db.query(
            DriverHealthRecord
        ).filter(
            DriverHealthRecord.user_id
            == user_id
        ).delete(
            synchronize_session=False
        )

        # Delete driver profile
        db.delete(profile)

        # Delete user account
        db.delete(user)

        db.commit()

    except Exception as exc:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to delete the driver: "
                f"{exc}"
            ),
        )

    # -----------------------------------------------------
    # RETURN
    # -----------------------------------------------------

    return {

        "message":
            "Driver deleted successfully.",

        "driver_id":
            driver_id,

        "user_id":
            user_id,
    }