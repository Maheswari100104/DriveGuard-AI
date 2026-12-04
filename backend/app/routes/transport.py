from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from pydantic import BaseModel
from pydantic import Field

from app.database.database import get_db

from app.database.models import (
    User,
    DriverProfile,
    TransportOrganization,
    Vehicle,
)


# =========================================================
# ROUTER
# =========================================================

router = APIRouter(
    prefix="/transport",
    tags=["Transport"],
)


# =========================================================
# SCHEMAS
# =========================================================


# ---------------------------------------------------------
# TRANSPORT ORGANIZATION RESPONSE
# ---------------------------------------------------------

class TransportOrganizationResponse(BaseModel):

    id: int

    name: str

    organization_code: str

    location: str

    phone: str | None = None

    address: str = ""

    admin_user_id: int | None = None

    class Config:
        from_attributes = True


# ---------------------------------------------------------
# ADMIN CREATE ORGANIZATION REQUEST
# ---------------------------------------------------------

class TransportOrganizationCreateRequest(BaseModel):

    admin_user_id: int

    name: str = Field(
        min_length=2,
        max_length=200,
    )

    organization_code: str = Field(
        min_length=2,
        max_length=50,
    )

    phone: str | None = Field(
        default=None,
        max_length=30,
    )

    address: str = Field(
        min_length=2,
        max_length=500,
    )

    location: str = Field(
        min_length=2,
        max_length=200,
    )


# ---------------------------------------------------------
# DRIVER ASSIGN ORGANIZATION REQUEST
# ---------------------------------------------------------

class TransportAssignRequest(BaseModel):

    user_id: int

    organization_id: int


# ---------------------------------------------------------
# VEHICLE SAVE REQUEST
# ---------------------------------------------------------

class VehicleSaveRequest(BaseModel):

    user_id: int

    vehicle_type: str

    registration_number: str

    brand: str | None = None

    model: str | None = None

    color: str | None = None

    manufacturing_year: int | None = None


# ---------------------------------------------------------
# VEHICLE RESPONSE
# ---------------------------------------------------------

class VehicleResponse(BaseModel):

    id: int

    vehicle_type: str

    registration_number: str

    brand: str | None = None

    model: str | None = None

    color: str | None = None

    manufacturing_year: int | None = None

    organization_id: int

    assigned_driver_id: int | None = None

    class Config:
        from_attributes = True


# =========================================================
# ADMIN - CREATE TRANSPORT ORGANIZATION
# =========================================================

@router.post(
    "/organizations",
    response_model=TransportOrganizationResponse,
)
def create_transport_organization(
    request: TransportOrganizationCreateRequest,
    db: Session = Depends(get_db),
):

    # -----------------------------------------------------
    # VALIDATE ADMIN USER
    # -----------------------------------------------------

    admin = (
        db.query(User)
        .filter(
            User.id == request.admin_user_id
        )
        .first()
    )

    if not admin:

        raise HTTPException(
            status_code=404,
            detail="Administrator account not found",
        )

    # -----------------------------------------------------
    # CLEAN INPUT
    # -----------------------------------------------------

    name = request.name.strip()

    organization_code = (
        request.organization_code
        .strip()
        .upper()
    )

    phone = (
        request.phone.strip()
        if request.phone
        else None
    )

    address = request.address.strip()

    location = request.location.strip()

    # -----------------------------------------------------
    # VALIDATE REQUIRED VALUES
    # -----------------------------------------------------

    if not name:

        raise HTTPException(
            status_code=400,
            detail="Organization name is required",
        )

    if not organization_code:

        raise HTTPException(
            status_code=400,
            detail="Organization ID / code is required",
        )

    if not address:

        raise HTTPException(
            status_code=400,
            detail="Organization address is required",
        )

    if not location:

        raise HTTPException(
            status_code=400,
            detail="Organization location is required",
        )

    # -----------------------------------------------------
    # CHECK DUPLICATE ORGANIZATION CODE
    # -----------------------------------------------------

    existing_code = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.organization_code
            == organization_code
        )
        .first()
    )

    if existing_code:

        raise HTTPException(
            status_code=400,
            detail=(
                "This organization ID / code "
                "is already registered"
            ),
        )

    # -----------------------------------------------------
    # CHECK WHETHER ADMIN ALREADY OWNS ORGANIZATION
    # -----------------------------------------------------

    existing_admin_organization = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.admin_user_id
            == request.admin_user_id
        )
        .first()
    )

    if existing_admin_organization:

        raise HTTPException(
            status_code=400,
            detail=(
                "This administrator already has "
                "a transport organization"
            ),
        )

    # -----------------------------------------------------
    # CREATE ORGANIZATION
    # -----------------------------------------------------

    organization = TransportOrganization(

        name=name,

        organization_code=
            organization_code,

        phone=phone,

        address=address,

        location=location,

        admin_user_id=
            request.admin_user_id,
    )

    db.add(organization)

    db.commit()

    db.refresh(organization)

    return organization


# =========================================================
# ADMIN - GET MY ORGANIZATION
# =========================================================

@router.get(
    "/admin-organization/{admin_user_id}",
    response_model=TransportOrganizationResponse,
)
def get_admin_organization(
    admin_user_id: int,
    db: Session = Depends(get_db),
):

    organization = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.admin_user_id
            == admin_user_id
        )
        .first()
    )

    if not organization:

        raise HTTPException(
            status_code=404,
            detail="Transport organization not found",
        )

    return organization


# =========================================================
# GET ALL TRANSPORT ORGANIZATIONS
# =========================================================

@router.get(
    "/organizations",
    response_model=list[TransportOrganizationResponse],
)
def get_organizations(
    db: Session = Depends(get_db),
):

    organizations = (
        db.query(TransportOrganization)
        .order_by(
            TransportOrganization.name.asc()
        )
        .all()
    )

    return organizations


# =========================================================
# GET MY ORGANIZATION - DRIVER
# =========================================================

@router.get(
    "/my-organization/{user_id}",
)
def get_my_organization(
    user_id: int,
    db: Session = Depends(get_db),
):

    driver = (
        db.query(DriverProfile)
        .filter(
            DriverProfile.user_id == user_id
        )
        .first()
    )

    if not driver:

        raise HTTPException(
            status_code=404,
            detail="Driver profile not found",
        )

    if not driver.organization_id:

        return {
            "assigned": False,
            "organization": None,
        }

    organization = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.id
            == driver.organization_id
        )
        .first()
    )

    if not organization:

        return {
            "assigned": False,
            "organization": None,
        }

    return {

        "assigned": True,

        "organization": {

            "id":
                organization.id,

            "name":
                organization.name,

            "organization_code":
                organization.organization_code,

            "location":
                organization.location,

            "phone":
                organization.phone,

            "address":
                organization.address,

        },
    }


# =========================================================
# ASSIGN DRIVER TO TRANSPORT ORGANIZATION
# =========================================================

@router.post("/assign")
def assign_organization(
    request: TransportAssignRequest,
    db: Session = Depends(get_db),
):

    driver = (
        db.query(DriverProfile)
        .filter(
            DriverProfile.user_id
            == request.user_id
        )
        .first()
    )

    if not driver:

        raise HTTPException(
            status_code=404,
            detail="Driver profile not found",
        )

    organization = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.id
            == request.organization_id
        )
        .first()
    )

    if not organization:

        raise HTTPException(
            status_code=404,
            detail="Transport organization not found",
        )

    driver.organization_id = organization.id

    db.commit()

    db.refresh(driver)

    return {

        "message":
            "Transport organization assigned successfully",

        "organization": {

            "id":
                organization.id,

            "name":
                organization.name,

            "organization_code":
                organization.organization_code,

            "location":
                organization.location,

            "phone":
                organization.phone,

            "address":
                organization.address,

        },
    }


# =========================================================
# GET VEHICLES FOR ORGANIZATION
# =========================================================

@router.get(
    "/organizations/{organization_id}/vehicles",
    response_model=list[VehicleResponse],
)
def get_organization_vehicles(
    organization_id: int,
    db: Session = Depends(get_db),
):

    organization = (
        db.query(TransportOrganization)
        .filter(
            TransportOrganization.id
            == organization_id
        )
        .first()
    )

    if not organization:

        raise HTTPException(
            status_code=404,
            detail="Transport organization not found",
        )

    vehicles = (
        db.query(Vehicle)
        .filter(
            Vehicle.organization_id
            == organization_id
        )
        .order_by(
            Vehicle.id.desc()
        )
        .all()
    )

    return vehicles


# =========================================================
# GET DRIVER'S ASSIGNED VEHICLE
# =========================================================

@router.get(
    "/my-vehicle/{user_id}",
)
def get_my_vehicle(
    user_id: int,
    db: Session = Depends(get_db),
):

    driver = (
        db.query(DriverProfile)
        .filter(
            DriverProfile.user_id == user_id
        )
        .first()
    )

    if not driver:

        raise HTTPException(
            status_code=404,
            detail="Driver profile not found",
        )

    if not driver.assigned_vehicle_id:

        return {
            "assigned": False,
            "vehicle": None,
        }

    vehicle = (
        db.query(Vehicle)
        .filter(
            Vehicle.id
            == driver.assigned_vehicle_id
        )
        .first()
    )

    if not vehicle:

        return {
            "assigned": False,
            "vehicle": None,
        }

    return {

        "assigned": True,

        "vehicle": {

            "id":
                vehicle.id,

            "vehicle_type":
                vehicle.vehicle_type,

            "registration_number":
                vehicle.registration_number,

            "brand":
                vehicle.brand,

            "model":
                vehicle.model,

            "color":
                vehicle.color,

            "manufacturing_year":
                vehicle.manufacturing_year,

            "organization_id":
                vehicle.organization_id,

            "assigned_driver_id":
                vehicle.assigned_driver_id,
        },
    }


# =========================================================
# SAVE / UPDATE DRIVER'S VEHICLE
# =========================================================

@router.post(
    "/my-vehicle/{user_id}",
)
def save_my_vehicle(
    user_id: int,
    request: VehicleSaveRequest,
    db: Session = Depends(get_db),
):

    # -----------------------------------------------------
    # VERIFY USER ID
    # -----------------------------------------------------

    if request.user_id != user_id:

        raise HTTPException(
            status_code=400,
            detail="User ID mismatch",
        )

    # -----------------------------------------------------
    # FIND DRIVER
    # -----------------------------------------------------

    driver = (
        db.query(DriverProfile)
        .filter(
            DriverProfile.user_id
            == user_id
        )
        .first()
    )

    if not driver:

        raise HTTPException(
            status_code=404,
            detail="Driver profile not found",
        )

    # -----------------------------------------------------
    # ORGANIZATION REQUIRED
    # -----------------------------------------------------

    if not driver.organization_id:

        raise HTTPException(
            status_code=400,
            detail=(
                "Please select a transport "
                "organization first"
            ),
        )

    # -----------------------------------------------------
    # VALIDATE VEHICLE TYPE
    # -----------------------------------------------------

    vehicle_type = (
        request.vehicle_type.strip()
    )

    if not vehicle_type:

        raise HTTPException(
            status_code=400,
            detail="Vehicle type is required",
        )

    # -----------------------------------------------------
    # VALIDATE REGISTRATION NUMBER
    # -----------------------------------------------------

    registration_number = (
        request.registration_number
        .strip()
        .upper()
    )

    if not registration_number:

        raise HTTPException(
            status_code=400,
            detail="Registration number is required",
        )

    # -----------------------------------------------------
    # FIND CURRENT VEHICLE
    # -----------------------------------------------------

    vehicle = None

    if driver.assigned_vehicle_id:

        vehicle = (
            db.query(Vehicle)
            .filter(
                Vehicle.id
                == driver.assigned_vehicle_id
            )
            .first()
        )

    # -----------------------------------------------------
    # CHECK REGISTRATION DUPLICATE
    # -----------------------------------------------------

    existing_vehicle = (
        db.query(Vehicle)
        .filter(
            Vehicle.registration_number
            == registration_number
        )
        .first()
    )

    if existing_vehicle:

        if (
            vehicle is None
            or existing_vehicle.id
            != vehicle.id
        ):

            raise HTTPException(
                status_code=400,
                detail=(
                    "This registration number "
                    "is already registered"
                ),
            )

    # -----------------------------------------------------
    # VALIDATE MANUFACTURING YEAR
    # -----------------------------------------------------

    if request.manufacturing_year is not None:

        if (
            request.manufacturing_year < 1990
            or request.manufacturing_year > 2100
        ):

            raise HTTPException(
                status_code=400,
                detail=(
                    "Please enter a valid "
                    "manufacturing year"
                ),
            )

    # -----------------------------------------------------
    # CREATE VEHICLE
    # -----------------------------------------------------

    if vehicle is None:

        vehicle = Vehicle(

            organization_id=
                driver.organization_id,

            vehicle_type=
                vehicle_type,

            registration_number=
                registration_number,

            brand=(
                request.brand.strip()
                if request.brand
                else None
            ),

            model=(
                request.model.strip()
                if request.model
                else None
            ),

            color=(
                request.color.strip()
                if request.color
                else None
            ),

            manufacturing_year=
                request.manufacturing_year,

            assigned_driver_id=
                user_id,
        )

        db.add(vehicle)

        db.flush()

        driver.assigned_vehicle_id = (
            vehicle.id
        )

    # -----------------------------------------------------
    # UPDATE EXISTING VEHICLE
    # -----------------------------------------------------

    else:

        if (
            vehicle.organization_id
            != driver.organization_id
        ):

            raise HTTPException(
                status_code=400,
                detail=(
                    "Vehicle does not belong "
                    "to your organization"
                ),
            )

        vehicle.vehicle_type = (
            vehicle_type
        )

        vehicle.registration_number = (
            registration_number
        )

        vehicle.brand = (
            request.brand.strip()
            if request.brand
            else None
        )

        vehicle.model = (
            request.model.strip()
            if request.model
            else None
        )

        vehicle.color = (
            request.color.strip()
            if request.color
            else None
        )

        vehicle.manufacturing_year = (
            request.manufacturing_year
        )

    # -----------------------------------------------------
    # LINK VEHICLE TO DRIVER
    # -----------------------------------------------------

    vehicle.assigned_driver_id = user_id

    driver.assigned_vehicle_id = (
        vehicle.id
    )

    # -----------------------------------------------------
    # SAVE DATABASE
    # -----------------------------------------------------

    db.commit()

    db.refresh(vehicle)

    return {

        "message":
            "Vehicle details saved successfully",

        "assigned":
            True,

        "vehicle": {

            "id":
                vehicle.id,

            "vehicle_type":
                vehicle.vehicle_type,

            "registration_number":
                vehicle.registration_number,

            "brand":
                vehicle.brand,

            "model":
                vehicle.model,

            "color":
                vehicle.color,

            "manufacturing_year":
                vehicle.manufacturing_year,

            "organization_id":
                vehicle.organization_id,

            "assigned_driver_id":
                vehicle.assigned_driver_id,
        },
    }