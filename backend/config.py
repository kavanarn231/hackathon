"""Central configuration for paths, API limits, model classes, and CORS."""

import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
DATABASE_URL = os.getenv(
    "RETINACARE_DATABASE_URL",
    f"sqlite:///{(BASE_DIR / 'dr_screening.db').as_posix()}",
)
UPLOAD_DIR = Path(os.getenv("RETINACARE_UPLOAD_DIR", str(BASE_DIR / "uploads")))
MODEL_DIR = BASE_DIR / "model"
MODEL_PATH = Path(os.getenv("RETINACARE_MODEL_PATH", str(MODEL_DIR / "retinacare.onnx")))
LOG_DIR = BASE_DIR / "logs"
LOG_PATH = LOG_DIR / "retinacare.log"
MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
CLASS_NAMES = ["No DR", "Mild DR", "Severe DR"]
CORS_ORIGINS = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:8765",
    "http://localhost:8765",
]
