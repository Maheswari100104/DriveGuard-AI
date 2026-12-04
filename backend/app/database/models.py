from datetime import date
from datetime import datetime

from sqlalchemy import Boolean
from sqlalchemy import Date
from sqlalchemy import DateTime
from sqlalchemy import ForeignKey
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Text

from sqlalchemy.orm import relationship
from sqlalchemy.orm import Mapped
from sqlalchemy.orm import mapped_column

from .database import Base


# =========================================================
# USERS
# =========================================================


class User(Base):

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False,
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    # -----------------------------------------------------
    # DRIVER PROFILE
    # -----------------------------------------------------

    profile = relationship(
        "DriverProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )

    # -----------------------------------------------------
    # ADMIN / FLEET PROFILE
    # -----------------------------------------------------

    admin_profile = relationship(
        "AdminProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        foreign_keys="AdminProfile.user_id",
    )

    # -----------------------------------------------------
    # TRUSTED / EMERGENCY CONTACTS
    # -----------------------------------------------------

    trusted_contacts = relationship(
        "TrustedContact",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    # -----------------------------------------------------
    # SAFETY SETTINGS
    # -----------------------------------------------------

    safety_settings = relationship(
        "SafetySettings",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )

    # -----------------------------------------------------
    # EMERGENCY EVENTS
    # -----------------------------------------------------

    emergency_events = relationship(
        "EmergencyEvent",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    # -----------------------------------------------------
    # PASSWORD RESET TOKENS
    # -----------------------------------------------------

    password_reset_tokens = relationship(
        "PasswordResetToken",
        back_populates="user",
        cascade="all, delete-orphan",
    )


# =========================================================
# ADMIN / FLEET PROFILE
# =========================================================


class AdminProfile(Base):

    __tablename__ = "admin_profiles"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # USER
    # -----------------------------------------------------

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        unique=True,
        nullable=False,
        index=True,
    )

    # -----------------------------------------------------
    # ADMIN USER
    # -----------------------------------------------------

    admin_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
        index=True,
    )

    # -----------------------------------------------------
    # ADMIN INFORMATION
    # -----------------------------------------------------

    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    company_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    phone: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    address: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    # -----------------------------------------------------
    # CREATED TIME
    # -----------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    # -----------------------------------------------------
    # RELATIONSHIP TO USER
    # -----------------------------------------------------

    user = relationship(
        "User",
        back_populates="admin_profile",
        foreign_keys=[user_id],
    )


# =========================================================
# TRANSPORT ORGANIZATION
# =========================================================


class TransportOrganization(Base):

    __tablename__ = "transport_organizations"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # ORGANIZATION INFORMATION
    # -----------------------------------------------------

    name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    organization_code: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
        index=True,
    )

    location: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    phone: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    address: Mapped[str] = mapped_column(
    Text,
    nullable=False,
    default="",
    )

    # -----------------------------------------------------
    # ADMIN OWNER
    # -----------------------------------------------------

    admin_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
        index=True,
    )

    # -----------------------------------------------------
    # CREATED TIME
    # -----------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    # -----------------------------------------------------
    # VEHICLES
    # -----------------------------------------------------

    vehicles = relationship(
        "Vehicle",
        back_populates="organization",
        cascade="all, delete-orphan",
    )

    # -----------------------------------------------------
    # DRIVERS
    # -----------------------------------------------------

    drivers = relationship(
        "DriverProfile",
        foreign_keys="DriverProfile.organization_id",
        back_populates="organization",
    )


# =========================================================
# VEHICLE
# =========================================================


class Vehicle(Base):

    __tablename__ = "vehicles"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # ORGANIZATION
    # -----------------------------------------------------

    organization_id: Mapped[int] = mapped_column(
        ForeignKey("transport_organizations.id"),
        nullable=False,
        index=True,
    )

    # -----------------------------------------------------
    # VEHICLE TYPE
    # -----------------------------------------------------

    vehicle_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    # -----------------------------------------------------
    # REGISTRATION / PLATE NUMBER
    # -----------------------------------------------------

    registration_number: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    # -----------------------------------------------------
    # BRAND
    # -----------------------------------------------------

    brand: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    # -----------------------------------------------------
    # MODEL
    # -----------------------------------------------------

    model: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    # -----------------------------------------------------
    # COLOR
    # -----------------------------------------------------

    color: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    # -----------------------------------------------------
    # MANUFACTURING YEAR
    # -----------------------------------------------------

    manufacturing_year: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    # -----------------------------------------------------
    # ASSIGNED DRIVER
    # -----------------------------------------------------

    assigned_driver_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
        index=True,
    )

    # -----------------------------------------------------
    # CREATED TIME
    # -----------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    # -----------------------------------------------------
    # ORGANIZATION RELATIONSHIP
    # -----------------------------------------------------

    organization = relationship(
        "TransportOrganization",
        back_populates="vehicles",
    )

    # -----------------------------------------------------
    # ASSIGNED DRIVER RELATIONSHIP
    # -----------------------------------------------------

    assigned_driver = relationship(
        "User",
        foreign_keys=[assigned_driver_id],
    )


# =========================================================
# DRIVER PROFILE
# =========================================================


class DriverProfile(Base):

    __tablename__ = "driver_profiles"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # USER
    # -----------------------------------------------------

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        unique=True,
        nullable=False,
    )

    # -----------------------------------------------------
    # DRIVER INFORMATION
    # -----------------------------------------------------

    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    age: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    phone: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    driving_experience: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    # -----------------------------------------------------
    # TRANSPORT ORGANIZATION
    # -----------------------------------------------------

    organization_id: Mapped[int | None] = mapped_column(
        ForeignKey("transport_organizations.id"),
        nullable=True,
        index=True,
    )

    # -----------------------------------------------------
    # ASSIGNED VEHICLE
    # -----------------------------------------------------

    assigned_vehicle_id: Mapped[int | None] = mapped_column(
        ForeignKey("vehicles.id"),
        nullable=True,
        index=True,
    )

    # -----------------------------------------------------
    # OLD VEHICLE FIELDS
    # -----------------------------------------------------
    #
    # Kept for compatibility with the existing database.
    #

    vehicle: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    vehicle_registration: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="",
    )

    # -----------------------------------------------------
    # DRIVER LICENSE
    # -----------------------------------------------------

    license_valid_from: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    license_expiry_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
        index=True,
    )

    
    license_document_path: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    license_verification_status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="not_submitted",
    )

    license_rejection_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # -----------------------------------------------------
    # DRIVER TYPE
    # -----------------------------------------------------

    driver_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="traveler",
    )

    # -----------------------------------------------------
    # USER RELATIONSHIP
    # -----------------------------------------------------

    user = relationship(
        "User",
        back_populates="profile",
    )

    # -----------------------------------------------------
    # ORGANIZATION RELATIONSHIP
    # -----------------------------------------------------

    organization = relationship(
        "TransportOrganization",
        foreign_keys=[organization_id],
        back_populates="drivers",
    )

    # -----------------------------------------------------
    # ASSIGNED VEHICLE RELATIONSHIP
    # -----------------------------------------------------

    assigned_vehicle = relationship(
        "Vehicle",
        foreign_keys=[assigned_vehicle_id],
        uselist=False,
    )


# =========================================================
# TRUSTED / EMERGENCY CONTACT
# =========================================================


class TrustedContact(Base):

    __tablename__ = "trusted_contacts"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # DRIVER
    # -----------------------------------------------------

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    # -----------------------------------------------------
    # CONTACT INFORMATION
    # -----------------------------------------------------

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    phone: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    contact_relationship: Mapped[str] = mapped_column(
        "relationship",
        String(100),
        nullable=False,
    )

    # -----------------------------------------------------
    # ENABLED
    # -----------------------------------------------------

    enabled: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    # -----------------------------------------------------
    # RELATIONSHIP
    # -----------------------------------------------------

    user = relationship(
        "User",
        back_populates="trusted_contacts",
    )


# =========================================================
# SAFETY SETTINGS
# =========================================================


class SafetySettings(Base):

    __tablename__ = "safety_settings"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # DRIVER
    # -----------------------------------------------------

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        unique=True,
        nullable=False,
    )

    # -----------------------------------------------------
    # EMERGENCY ESCALATION TIME
    # -----------------------------------------------------

    escalation_seconds: Mapped[int] = mapped_column(
        Integer,
        default=30,
        nullable=False,
    )

    # -----------------------------------------------------
    # EMERGENCY ALERT METHOD
    # -----------------------------------------------------

    alert_method: Mapped[str] = mapped_column(
        String(30),
        default="sms",
        nullable=False,
    )

    # -----------------------------------------------------
    # RELATIONSHIP
    # -----------------------------------------------------

    user = relationship(
        "User",
        back_populates="safety_settings",
    )


# =========================================================
# EMERGENCY EVENTS
# =========================================================


class EmergencyEvent(Base):

    __tablename__ = "emergency_events"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # DRIVER
    # -----------------------------------------------------

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    # -----------------------------------------------------
    # TRUSTED / EMERGENCY CONTACT
    # -----------------------------------------------------

    contact_id: Mapped[int | None] = mapped_column(
        ForeignKey("trusted_contacts.id"),
        nullable=True,
    )

    # -----------------------------------------------------
    # EMERGENCY REASON
    # -----------------------------------------------------

    reason: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    # -----------------------------------------------------
    # ALERT METHOD
    # -----------------------------------------------------

    alert_method: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="sms",
    )

    # -----------------------------------------------------
    # EMERGENCY STATUS
    # -----------------------------------------------------

    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="pending",
    )

    # -----------------------------------------------------
    # DRIVER LOCATION
    # -----------------------------------------------------

    latitude: Mapped[float | None] = mapped_column(
        nullable=True,
    )

    longitude: Mapped[float | None] = mapped_column(
        nullable=True,
    )

    # -----------------------------------------------------
    # EVENT CREATED TIME
    # -----------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    # -----------------------------------------------------
    # RELATIONSHIP
    # -----------------------------------------------------

    user = relationship(
        "User",
        back_populates="emergency_events",
    )


# =========================================================
# PASSWORD RESET TOKENS
# =========================================================


class PasswordResetToken(Base):

    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # USER
    # -----------------------------------------------------

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    # -----------------------------------------------------
    # TOKEN
    # -----------------------------------------------------

    token: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False,
    )

    # -----------------------------------------------------
    # EXPIRATION
    # -----------------------------------------------------

    expires_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
    )

    # -----------------------------------------------------
    # USED
    # -----------------------------------------------------

    used: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )

    # -----------------------------------------------------
    # CREATED
    # -----------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    # -----------------------------------------------------
    # RELATIONSHIP
    # -----------------------------------------------------

    user = relationship(
        "User",
        back_populates="password_reset_tokens",
    )


# =========================================================
# DRIVER HEALTH MONITORING
# =========================================================


class DriverHealthRecord(Base):

    __tablename__ = "driver_health_records"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # -----------------------------------------------------
    # DRIVER
    # -----------------------------------------------------

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    # -----------------------------------------------------
    # DROWSINESS
    # -----------------------------------------------------

    drowsy: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    eye_status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="unknown",
    )

    drowsiness_duration: Mapped[float] = mapped_column(
        nullable=False,
        default=0.0,
    )

    # -----------------------------------------------------
    # EMOTION
    # -----------------------------------------------------

    emotion: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="Unknown",
    )

    emotion_confidence: Mapped[float] = mapped_column(
        nullable=False,
        default=0.0,
    )

    # -----------------------------------------------------
    # FACE
    # -----------------------------------------------------

    face_detected: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    # -----------------------------------------------------
    # DRIVER LOCATION
    # -----------------------------------------------------

    latitude: Mapped[float | None] = mapped_column(
        nullable=True,
    )

    longitude: Mapped[float | None] = mapped_column(
        nullable=True,
    )

    # -----------------------------------------------------
    # CREATED TIME
    # -----------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
        index=True,
    )

    # -----------------------------------------------------
    # RELATIONSHIP
    # -----------------------------------------------------

    user = relationship(
        "User",
    )

    
# =========================================================
# DRIVER TASK / SAVARI
# =========================================================

class DriverTask(Base):
    __tablename__ = "driver_tasks"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # Driver receiving the task
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    # Admin who assigned the task
    assigned_by: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="",
    )

    pickup_location: Mapped[str] = mapped_column(
        String(300),
        nullable=False,
    )

    destination: Mapped[str] = mapped_column(
        String(300),
        nullable=False,
    )

    scheduled_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="assigned",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )
