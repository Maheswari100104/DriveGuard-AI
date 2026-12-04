
from datetime import date
from pathlib import Path
from uuid import uuid4
from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import (
    AdminProfile,
    DriverProfile,
    TransportOrganization,
    User,
)

router = APIRouter(prefix="/license", tags=["Driving License"])

UPLOAD_DIR = Path("uploads/licenses")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


# =========================================================
# SHARED HELPERS
# =========================================================

def get_admin_organization_ids(
    admin_user_id: int,
    db: Session,
) -> set[int]:
    """
    Confirm that the supplied user has an AdminProfile and
    return the transport organizations owned by that admin.
    """

    admin = (
        db.query(AdminProfile)
        .filter(AdminProfile.user_id == admin_user_id)
        .first()
    )

    if not admin:
        raise HTTPException(
            status_code=403,
            detail="Admin access denied.",
        )

    organization_rows = (
        db.query(TransportOrganization.id)
        .filter(
            TransportOrganization.admin_user_id == admin_user_id
        )
        .all()
    )

    return {organization_id for (organization_id,) in organization_rows}


def get_admin_driver(
    user_id: int,
    organization_ids: set[int],
    db: Session,
) -> DriverProfile:
    """Find a driver belonging to one of the admin's organizations."""

    if not organization_ids:
        raise HTTPException(
            status_code=404,
            detail="Licence submission not found.",
        )

    driver = (
        db.query(DriverProfile)
        .filter(
            DriverProfile.user_id == user_id,
            DriverProfile.organization_id.in_(organization_ids),
            DriverProfile.license_document_path.isnot(None),
        )
        .first()
    )

    if not driver:
        raise HTTPException(
            status_code=404,
            detail="Licence submission not found.",
        )

    return driver


def get_expiry_status(expiry: date | None) -> str:
    """Calculate licence expiry status from the current date."""

    if not expiry:
        return "unknown"

    days_remaining = (expiry - date.today()).days

    if days_remaining < 0:
        return "expired"

    if days_remaining <= 30:
        return "expiring_soon"

    return "valid"


def get_safe_document_path(document_path: str) -> Path:
    """
    Resolve a stored document path and ensure it stays inside
    the licence upload directory.
    """

    upload_root = UPLOAD_DIR.resolve()
    candidate = Path(document_path)

    if not candidate.is_absolute():
        candidate = Path.cwd() / candidate

    resolved = candidate.resolve()

    try:
        resolved.relative_to(upload_root)
    except ValueError:
        raise HTTPException(
            status_code=403,
            detail="Access to this document is not permitted.",
        )

    if not resolved.is_file():
        raise HTTPException(
            status_code=404,
            detail="The uploaded licence document was not found.",
        )

    return resolved


# =========================================================
# DRIVER: UPLOAD LICENCE
# =========================================================

@router.post("/upload/{user_id}")
async def upload_license(
    user_id: int,
    license_valid_from: date | None = Form(None),
    license_expiry_date: date | None = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Upload a driving licence for review."""

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    driver = (
        db.query(DriverProfile)
        .filter(DriverProfile.user_id == user_id)
        .first()
    )

    if not driver:
        raise HTTPException(
            status_code=404,
            detail="Driver profile not found.",
        )

    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Upload a PDF, JPG, JPEG, or PNG file.",
        )

    if (
        license_valid_from
        and license_expiry_date
        and license_expiry_date < license_valid_from
    ):
        raise HTTPException(
            status_code=400,
            detail="Expiry date cannot be earlier than the valid-from date.",
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 5 MB.",
        )

    saved_name = f"{user_id}_{uuid4().hex}{extension}"
    destination = UPLOAD_DIR / saved_name

    try:
        destination.write_bytes(content)

        driver.license_document_path = str(destination)
        driver.license_valid_from = license_valid_from
        driver.license_expiry_date = license_expiry_date
        driver.license_verification_status = "pending"
        driver.license_rejection_reason = None

        db.commit()

    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail="Could not save the licence document.",
        )

    finally:
        await file.close()

    return {
        "success": True,
        "message": "Licence uploaded and submitted for review.",
        "user_id": user_id,
        "status": "pending",
    }


# =========================================================
# DRIVER: VIEW LICENCE STATUS
# =========================================================

@router.get("/status/{user_id}")
def get_license_status(
    user_id: int,
    db: Session = Depends(get_db),
):
    """View licence verification status and expiry for a driver."""

    driver = (
        db.query(DriverProfile)
        .filter(DriverProfile.user_id == user_id)
        .first()
    )

    if not driver:
        raise HTTPException(
            status_code=404,
            detail="Driver profile not found.",
        )

    return {
        "user_id": user_id,
        "license_valid_from": driver.license_valid_from,
        "license_expiry_date": driver.license_expiry_date,
        "expiry_status": get_expiry_status(
            driver.license_expiry_date
        ),
        "verification_status": driver.license_verification_status,
        "rejection_reason": driver.license_rejection_reason,
    }


# =========================================================
# ADMIN: LIST LICENCE SUBMISSIONS
# =========================================================

@router.get("/admin/submissions")
def list_license_submissions(
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """
    List licence submissions for drivers in the admin's
    transport organizations.
    """

    organization_ids = get_admin_organization_ids(
        admin_user_id,
        db,
    )

    if not organization_ids:
        return []

    rows = (
        db.query(DriverProfile, User.email)
        .join(User, User.id == DriverProfile.user_id)
        .filter(
            DriverProfile.organization_id.in_(organization_ids),
            DriverProfile.license_document_path.isnot(None),
        )
        .order_by(DriverProfile.user_id.desc())
        .all()
    )

    results = []

    for driver, email in rows:
        results.append({
            "user_id": driver.user_id,
            "name": driver.full_name,
            "email": email,
            "phone": driver.phone,
            "license_valid_from": driver.license_valid_from,
            "license_expiry_date": driver.license_expiry_date,
            "expiry_status": get_expiry_status(
                driver.license_expiry_date
            ),
            "verification_status": driver.license_verification_status,
            "rejection_reason": driver.license_rejection_reason,
            "document_url": (
                f"/license/admin/document/{driver.user_id}"
                f"?admin_user_id={admin_user_id}"
            ),
        })

    return results


# =========================================================
# ADMIN: VIEW UPLOADED DOCUMENT
# =========================================================

@router.get("/admin/document/{user_id}")
def view_license_document(
    user_id: int,
    admin_user_id: int = Query(...),
    db: Session = Depends(get_db),
):
    """Return a submitted licence document for Admin review."""

    organization_ids = get_admin_organization_ids(
        admin_user_id,
        db,
    )

    driver = get_admin_driver(
        user_id,
        organization_ids,
        db,
    )

    stored_path = driver.license_document_path

    if not stored_path:
        raise HTTPException(
            status_code=404,
            detail="No licence document has been uploaded.",
        )

    document = get_safe_document_path(stored_path)
    extension = document.suffix.lower()

    media_types = {
        ".pdf": "application/pdf",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
    }

    return FileResponse(
        path=document,
        media_type=media_types.get(
            extension,
            "application/octet-stream",
        ),
        filename=document.name,
        content_disposition_type="inline",
        headers={"X-Content-Type-Options": "nosniff"},
    )


# =========================================================
# ADMIN: APPROVE OR REJECT LICENCE
# =========================================================

@router.patch("/admin/review/{user_id}")
def review_license(
    user_id: int,
    admin_user_id: int = Query(...),
    status: Literal["approved", "rejected"] = Query(...),
    reason: str | None = Query(None, max_length=1000),
    db: Session = Depends(get_db),
):
    """Approve or reject a licence submitted by an assigned driver."""

    organization_ids = get_admin_organization_ids(
        admin_user_id,
        db,
    )

    driver = get_admin_driver(
        user_id,
        organization_ids,
        db,
    )

    if status == "approved":
        if not driver.license_expiry_date:
            raise HTTPException(
                status_code=400,
                detail="Cannot approve a licence without an expiry date.",
            )

        if driver.license_expiry_date < date.today():
            raise HTTPException(
                status_code=400,
                detail="Cannot approve an expired licence.",
            )

        driver.license_verification_status = "approved"
        driver.license_rejection_reason = None

    else:
        if not reason or not reason.strip():
            raise HTTPException(
                status_code=400,
                detail="Please provide a rejection reason.",
            )

        driver.license_verification_status = "rejected"
        driver.license_rejection_reason = reason.strip()

    try:
        db.commit()
        db.refresh(driver)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not save the licence review decision.",
        )

    return {
        "success": True,
        "message": f"Licence {status} successfully.",
        "user_id": driver.user_id,
        "verification_status": driver.license_verification_status,
        "rejection_reason": driver.license_rejection_reason,
        "expiry_status": get_expiry_status(
            driver.license_expiry_date
        ),
    }
