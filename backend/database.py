"""Create the local SQLAlchemy engine, sessions, and FastAPI database dependency."""

from collections.abc import Generator
import sqlite3
from typing import Any

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from config import DATABASE_URL


class Base(DeclarativeBase):
    """Base class shared by all SQLAlchemy table models."""


def build_engine(database_url: str = DATABASE_URL) -> Engine:
    """Build a SQLAlchemy engine and enable SQLite foreign-key enforcement."""
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    engine = create_engine(database_url, connect_args=connect_args)

    if database_url.startswith("sqlite"):
        @event.listens_for(engine, "connect")
        def enable_foreign_keys(
            dbapi_connection: sqlite3.Connection,
            _connection_record: Any,
        ) -> None:
            """Enable SQLite foreign keys for each newly opened connection."""
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


engine = build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """Provide one database session for a request and always close it."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def allocate_public_code(session: Session, counter_name: str, prefix: str) -> str:
    """Atomically advance a persistent SQLite counter and format a public code."""
    from models import IdCounter

    statement = (
        sqlite_insert(IdCounter)
        .values(name=counter_name, value=1)
        .on_conflict_do_update(
            index_elements=[IdCounter.name],
            set_={"value": IdCounter.value + 1},
        )
        .returning(IdCounter.value)
    )
    next_value = session.execute(statement).scalar_one()
    return f"{prefix}{next_value:04d}"
