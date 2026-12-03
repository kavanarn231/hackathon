"""Define patient, screening, and persistent code-counter database tables."""

from datetime import date, datetime, timezone

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from config import CLASS_NAMES
from database import Base


def utc_now() -> datetime:
    """Return a timezone-aware UTC timestamp for database records."""
    return datetime.now(timezone.utc)


class Patient(Base):
    """Store one registered patient and their unique public code."""

    __tablename__ = "patients"
    __table_args__ = (
        CheckConstraint("age >= 1 AND age <= 120", name="check_patient_age"),
        {"sqlite_autoincrement": True},
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    patient_code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    gender: Mapped[str] = mapped_column(String(20), nullable=False)
    contact: Mapped[str] = mapped_column(String(10), nullable=False)
    registration_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    screenings: Mapped[list["Screening"]] = relationship(
        back_populates="patient",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Screening(Base):
    """Store a screening record and its optional future classification."""

    __tablename__ = "screenings"
    __table_args__ = (
        CheckConstraint(
            "classification IS NULL OR classification IN ("
            + ", ".join(f"'{name}'" for name in CLASS_NAMES)
            + ")",
            name="check_screening_classification",
        ),
        CheckConstraint("status IN ('Pending', 'Completed')", name="check_screening_status"),
        {"sqlite_autoincrement": True},
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    screening_code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    image_filename: Mapped[str] = mapped_column(String(100), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    screening_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    classification: Mapped[str | None] = mapped_column(String(30), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="Pending", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    patient: Mapped[Patient] = relationship(back_populates="screenings")


class IdCounter(Base):
    """Persist monotonic public-code counters so deleted codes are never reused."""

    __tablename__ = "id_counters"

    name: Mapped[str] = mapped_column(String(30), primary_key=True)
    value: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
