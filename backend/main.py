"""Assemble the FastAPI application, CORS policy, logging, and route modules."""

import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from config import CORS_ORIGINS, LOG_DIR, LOG_PATH
from routers import dashboard, health, patients, screenings


def configure_logging() -> None:
    """Send application logs to both the console and a local log file."""
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    root_logger = logging.getLogger()
    root_logger.setLevel(logging.INFO)
    formatter = logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s")
    if not any(getattr(handler, "baseFilename", None) == str(LOG_PATH) for handler in root_logger.handlers):
        file_handler = logging.FileHandler(LOG_PATH, encoding="utf-8")
        file_handler.setFormatter(formatter)
        root_logger.addHandler(file_handler)
    if not any(isinstance(handler, logging.StreamHandler) and not isinstance(handler, logging.FileHandler)
               for handler in root_logger.handlers):
        console_handler = logging.StreamHandler()
        console_handler.setFormatter(formatter)
        root_logger.addHandler(console_handler)


@asynccontextmanager
async def lifespan(application: FastAPI) -> AsyncIterator[None]:
    """Initialize logging and ensure registered SQLAlchemy tables exist."""
    configure_logging()
    from database import Base, engine
    import models  # noqa: F401

    active_engine = getattr(application.state, "database_engine", engine)
    Base.metadata.create_all(bind=active_engine)
    yield


app = FastAPI(
    title="RetinaCare API",
    description="Local diabetic-retinopathy screening records; AI analysis is not available yet.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    """Return request validation failures in one readable detail format."""
    messages = [str(error["msg"]).removeprefix("Value error, ") for error in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": "; ".join(messages)})


@app.exception_handler(IntegrityError)
async def integrity_error_handler(_: Request, exc: IntegrityError) -> JSONResponse:
    """Log database constraint conflicts and return a safe conflict response."""
    logging.getLogger(__name__).warning("Database constraint conflict: %s", exc.__class__.__name__)
    return JSONResponse(
        status_code=409,
        content={"detail": "The record conflicts with existing database data."},
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Log internal exception details locally and return a safe generic error."""
    logging.getLogger(__name__).exception("Unexpected error while handling %s", request.url.path, exc_info=exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected error occurred. Check the local server log."},
    )


app.include_router(health.router)
app.include_router(patients.router)
app.include_router(screenings.router)
app.include_router(dashboard.router)
