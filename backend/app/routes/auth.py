import re
import secrets

from datetime import datetime
from datetime import timedelta

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from pydantic import BaseModel
from pydantic import EmailStr

from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import User
from app.database.models import PasswordResetToken

from app.services.security import (
    hash_password,
    verify_password,
)


router = APIRouter()


# =========================================================
# REGISTER
# =========================================================

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterResponse(BaseModel):
    id: int
    email: str
    message: str


# =========================================================
# LOGIN
# =========================================================

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    id: int
    email: str
    message: str


# =========================================================
# FORGOT PASSWORD
# =========================================================

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ForgotPasswordResponse(BaseModel):
    message: str
    reset_token: str | None = None


# =========================================================
# RESET PASSWORD
# =========================================================

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class ResetPasswordResponse(BaseModel):
    message: str


# =========================================================
# PASSWORD VALIDATION
# =========================================================

def validate_password(password: str) -> None:
    """
    DriveGuard AI password policy:

    - Minimum 8 characters
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one number
    - At least one special character
    - Maximum 72 UTF-8 bytes for bcrypt
    """

    password_length = len(
        password.encode("utf-8")
    )

    if password_length < 8:
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must contain at least "
                "8 characters."
            ),
        )

    if password_length > 72:
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must not exceed "
                "72 characters."
            ),
        )

    if not re.search(
        r"[A-Z]",
        password,
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must contain at least "
                "one uppercase letter."
            ),
        )

    if not re.search(
        r"[a-z]",
        password,
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must contain at least "
                "one lowercase letter."
            ),
        )

    if not re.search(
        r"[0-9]",
        password,
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must contain at least "
                "one number."
            ),
        )

    if not re.search(
        r"[^A-Za-z0-9]",
        password,
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must contain at least "
                "one special character."
            ),
        )


# =========================================================
# REGISTER USER
# =========================================================

@router.post(
    "/register",
    response_model=RegisterResponse,
)
def register_user(
    request: RegisterRequest,
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(User)
        .filter(
            User.email == request.email
        )
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail=(
                "An account with this email "
                "already exists."
            ),
        )

    validate_password(
        request.password
    )

    user = User(
        email=request.email,
        password_hash=hash_password(
            request.password
        ),
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "id": user.id,
        "email": user.email,
        "message": (
            "User registered successfully."
        ),
    }


# =========================================================
# LOGIN USER
# =========================================================

@router.post(
    "/login",
    response_model=LoginResponse,
)
def login_user(
    request: LoginRequest,
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .filter(
            User.email == request.email
        )
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail=(
                "Invalid email or password."
            ),
        )

    password_valid = verify_password(
        request.password,
        user.password_hash,
    )

    if not password_valid:
        raise HTTPException(
            status_code=401,
            detail=(
                "Invalid email or password."
            ),
        )

    return {
        "id": user.id,
        "email": user.email,
        "message": "Login successful.",
    }


# =========================================================
# FORGOT PASSWORD
# =========================================================

@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
)
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .filter(
            User.email == request.email
        )
        .first()
    )

    # We return the same message even when the
    # email does not exist.
    #
    # This prevents exposing which email addresses
    # have DriveGuard AI accounts.
    if user is None:
        return {
            "message": (
                "If an account exists for this "
                "email, password reset instructions "
                "are available."
            ),
            "reset_token": None,
        }

    # Invalidate any previous unused tokens
    # for this user.
    previous_tokens = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.user_id
            == user.id,
            PasswordResetToken.used
            == False,
        )
        .all()
    )

    for previous_token in previous_tokens:
        previous_token.used = True

    # Generate a secure random token.
    reset_token = secrets.token_urlsafe(48)

    # Token expires after 15 minutes.
    expires_at = (
        datetime.utcnow()
        + timedelta(minutes=15)
    )

    token_record = PasswordResetToken(
        user_id=user.id,
        token=reset_token,
        expires_at=expires_at,
        used=False,
    )

    db.add(token_record)
    db.commit()

    return {
        "message": (
            "If an account exists for this "
            "email, password reset instructions "
            "are available."
        ),

        # Development/testing only.
        #
        # Later this token will be sent through
        # an email service instead.
        "reset_token": reset_token,
    }


# =========================================================
# RESET PASSWORD
# =========================================================

@router.post(
    "/reset-password",
    response_model=ResetPasswordResponse,
)
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    token_record = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.token
            == request.token
        )
        .first()
    )

    if token_record is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid password reset token.",
        )

    if token_record.used:
        raise HTTPException(
            status_code=400,
            detail=(
                "This password reset token "
                "has already been used."
            ),
        )

    if (
        datetime.utcnow()
        > token_record.expires_at
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "This password reset token "
                "has expired."
            ),
        )

    validate_password(
        request.new_password
    )

    user = (
        db.query(User)
        .filter(
            User.id
            == token_record.user_id
        )
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=400,
            detail="User account not found.",
        )

    # Hash the new password before storing it.
    user.password_hash = hash_password(
        request.new_password
    )

    # Make the reset token unusable.
    token_record.used = True

    db.commit()

    return {
        "message": (
            "Password reset successfully."
        ),
    }