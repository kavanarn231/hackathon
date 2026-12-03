# RetinaCare local backend

RetinaCare is a local FastAPI backend for patient records and diabetic-retinopathy screening images. It uses SQLite and SQLAlchemy, runs on the laptop, and makes no cloud or external API calls. The finished frontend is a separate project and has not been modified or connected to this API.

**Demo safety:** Do not use real patient information or real clinical images. This demo has no real authentication, authorization, encryption, or clinical validation. Keep the API bound to localhost.

## Folder structure

```text
Diabetic_Retinopathy_Backend/
├── main.py
├── config.py
├── database.py
├── models.py
├── schemas.py
├── routers/
│   ├── patients.py
│   ├── screenings.py
│   └── dashboard.py
├── services/
│   ├── prediction_service.py
│   ├── gradcam_service.py
│   └── storage_service.py
├── uploads/                 # Runtime image files; starts empty
├── model/                   # Future model file; starts empty
├── tests/
├── pytest.ini               # Keeps archived legacy tests out of active discovery
├── legacy_backend/          # Preserved older backend; not the active application
├── logs/                    # Created at startup
├── requirements.txt
└── README.md
```

## Set up on Windows

Open PowerShell in this folder:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

After the pinned local packages are installed, the application and its SQLite database work offline. The API listens at `http://127.0.0.1:8000`; OpenAPI documentation is available at `http://127.0.0.1:8000/docs`.

The default database is `dr_screening.db` in this folder. Uploaded images are stored under `uploads/`, and application logs go to `logs/retinacare.log` and the console. `RETINACARE_DATABASE_URL`, `RETINACARE_UPLOAD_DIR`, and `RETINACARE_MODEL_PATH` can override those paths for local development and tests. The configured browser origins are in `config.py`.

The frontend is a separate finished project. Run it independently with Live Server on port 5500 or 8765. This backend does not edit frontend files or change the frontend's local-storage behavior. The older backend that was inside the frontend is preserved under `legacy_backend/`; it is not registered by the active `main.py`. Use only the top-level backend's `main.py`. Active CORS origins are defined centrally in the top-level `config.py`.

## API

All JSON endpoints are under `/api`. Patient and screening codes below are examples; actual codes are allocated sequentially and persist across deletions. JSON errors use `{"detail":"..."}` except the explicit model-unavailable response.

Invalid input returns `422`, unsupported image content returns `415`, an oversized image returns `413`, missing records return `404`, database constraint conflicts return `409`, and unavailable model operations return `503`. Unexpected server failures return a generic `500` detail; internal exception details are written only to the local log.

### Health

`GET /api/health`

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

Example response:

```json
{"status":"ok","model_loaded":false}
```

### Patients

`POST /api/patients` creates a patient. Name is trimmed and must contain 2–100 characters, age must be 1–120, gender must be `Male`, `Female`, or `Other`, contact must contain exactly 10 digits, and registration date defaults to today and cannot be in the future. Unknown JSON fields are rejected.

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:8000/api/patients `
  -ContentType 'application/json' `
  -Body '{"name":"Alex Sample","age":46,"gender":"Female","contact":"1234567890","registration_date":"2026-12-03"}'
```

Example response (`201 Created`):

```json
{
  "id":1,
  "patient_code":"DR-0001",
  "name":"Alex Sample",
  "age":46,
  "gender":"Female",
  "contact":"1234567890",
  "registration_date":"2026-12-03",
  "created_at":"2026-12-03T10:00:00Z"
}
```

- `GET /api/patients` — list all patients.
- `GET /api/patients?q=alex` — search patient name or patient code.
- `GET /api/patients/DR-0001` — retrieve one patient.
- `PUT /api/patients/DR-0001` — replace editable fields using the same JSON fields and validation as create.
- `DELETE /api/patients/DR-0001` — delete the patient, their screening rows, and their uploaded image files.

Example list/search request: `GET /api/patients?q=alex`

```json
[
  {
    "id":1,
    "patient_code":"DR-0001",
    "name":"Alex Sample",
    "age":46,
    "gender":"Female",
    "contact":"1234567890",
    "registration_date":"2026-12-03",
    "created_at":"2026-12-03T10:00:00Z"
  }
]
```

`GET /api/patients/DR-0001` returns the single patient object shown above. To update the patient, send `PUT /api/patients/DR-0001` with a full JSON body:

```json
{"name":"Alex Sample","age":47,"gender":"Female","contact":"1234567890","registration_date":"2026-12-03"}
```

The response is the updated patient object shown above with status `200`.

Successful deletion returns `200` and reports the number of removed screenings. Any image-cleanup failure is also reported:

```json
{"message":"Patient DR-0001 deleted; 2 screening(s) removed. Associated image files removed.","removed_screenings":2,"image_cleanup_failures":0}
```

An unknown patient returns `404`:

```json
{"detail":"Patient not found."}
```

### Screenings

`POST /api/screenings` accepts multipart form fields `patient_code` and `image`. Only valid JPG/JPEG or PNG content is accepted; images are limited to 5 MiB. The patient must already exist.

```powershell
curl.exe -X POST http://127.0.0.1:8000/api/screenings `
  -F "patient_code=DR-0001" `
  -F "image=@C:\path\to\retina.jpg"
```

An accepted upload gets a random UUID filename in `uploads/`. The original client filename is retained only as record metadata. Upload does **not** call AI; its classification is null and its status is `Pending`.

Example response (`201 Created`):

```json
{
  "id":1,
  "screening_code":"SCR-0001",
  "patient_id":1,
  "image_filename":"8b8b2a987e834603920bc14d24e07b77.jpg",
  "original_filename":"retina.jpg",
  "screening_date":"2026-12-03T10:01:00Z",
  "classification":null,
  "status":"Pending",
  "created_at":"2026-12-03T10:01:00Z",
  "patient":{
    "patient_code":"DR-0001",
    "name":"Alex Sample",
    "age":46,
    "gender":"Female"
  }
}
```

- `GET /api/screenings` — list screening history. Optional `q` searches patient name/code; `classification` accepts `No DR`, `Mild DR`, `Severe DR`, or `Pending`; `page` starts at 1 and `page_size` is 1–100 (default 20).
- `GET /api/screenings/SCR-0001` — full screening details with the associated patient.
- `GET /api/screenings/SCR-0001/image` — return the stored image bytes. The resolved file must remain inside `uploads/`.
- `DELETE /api/screenings/SCR-0001` — delete the screening and its image.
- `POST /api/screenings/SCR-0001/analyze` — request future model inference. Until the real model is available this returns:

```json
{"status":"model_not_available","message":"The AI model is not connected yet."}
```

The response status is `503 Service Unavailable`; the screening remains `Pending` with null classification.

- `GET /api/screenings/SCR-0001/gradcam` — request future Grad-CAM visualization. It returns the same `503 model_not_available` JSON response and does not create an image.

Example filtered, paginated list request: `GET /api/screenings?q=Alex&classification=Pending&page=1&page_size=20`

```json
{
  "items": [
    {
      "id":1,
      "screening_code":"SCR-0001",
      "patient_id":1,
      "image_filename":"8b8b2a987e834603920bc14d24e07b77.jpg",
      "original_filename":"retina.jpg",
      "screening_date":"2026-12-03T10:01:00Z",
      "classification":null,
      "status":"Pending",
      "created_at":"2026-12-03T10:01:00Z",
      "patient":{
        "patient_code":"DR-0001",
        "name":"Alex Sample",
        "age":46,
        "gender":"Female"
      }
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```

`GET /api/screenings/SCR-0001` returns the screening object shown above. `GET /api/screenings/SCR-0001/image` returns `200` with `Content-Type: image/jpeg` and the stored image bytes (not a JSON response).

`DELETE /api/screenings/SCR-0001` returns `200`:

```json
{"message":"Screening SCR-0001 deleted.","image_cleanup_failures":0}
```

`POST /api/screenings/SCR-0001/analyze` and `GET /api/screenings/SCR-0001/gradcam` have no request body. Each currently returns `503`:

```json
{"status":"model_not_available","message":"The AI model is not connected yet."}
```

An unknown patient on upload returns `404 {"detail":"Patient not found."}`. Unsupported/corrupt image content returns `415 {"detail":"The uploaded file is not a valid supported image."}` (unsupported extension has a JPG/PNG-specific detail). Files larger than 5 MiB return `413`.

### Dashboard

`GET /api/dashboard/stats` returns totals calculated from the database, including the five most recent screenings.

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/dashboard/stats
```

Example response for an empty database:

```json
{
  "total_patients":0,
  "total_screenings":0,
  "no_dr":0,
  "mild_dr":0,
  "severe_dr":0,
  "pending":0,
  "recent_screenings":[]
}
```

## Database and code allocation

- `patients` stores an internal integer ID, unique public `patient_code`, validated demographic fields, registration date, and creation timestamp.
- `screenings` stores an internal integer ID, unique public `screening_code`, patient foreign key, stored UUID filename, original filename, dates, nullable classification, and `Pending`/`Completed` status.
- `id_counters` stores persistent atomic counters for patient and screening codes.

Public codes use `DR-0001`, `DR-0002`, … and `SCR-0001`, `SCR-0002`, …. A SQLite upsert increments the relevant counter in the same transaction as record creation. Deleting the newest patient or screening does not reset or reuse its code. SQLite foreign-key enforcement is enabled. Deleting a patient cascades to its screening records and their image files.

## Future model and Grad-CAM integration

`config.py` defines `CLASS_NAMES` once, in the fixed order `["No DR", "Mild DR", "Severe DR"]`, and points to the future model file under `model/`. `services/prediction_service.py` exposes `predict(image_path)` and lazily checks for the model. The dataset, trained model, preprocessing details, and inference runtime are not available yet. Therefore, prediction and Grad-CAM remain unavailable and never return a placeholder class, confidence score, or generated visualization.

When a verified model and runtime are ready, implement its documented preprocessing and real inference in `prediction_service.py`; only a validated result should set classification and change status to `Completed`. Implement real heatmap generation separately in `gradcam_service.py`. No model runtime or machine-learning package is installed by this starter backend.

## Tests and limitations

Install the requirements above and run:

```powershell
python -m pytest -q
```

`pytest.ini` limits discovery to the active project's `tests/` folder; the preserved `legacy_backend/` snapshot has its own older test file and is not part of the active API suite. Active tests use temporary SQLite databases, upload directories, and an absent temporary model path. They cover health, schema creation and foreign keys, patient validation and non-reused codes, valid and invalid uploads, screening history and deletion, dashboard counts, unavailable prediction/Grad-CAM, cascade cleanup, safe errors, and CORS. Tests do not contain generated classifications, confidence scores, or heatmaps.

This is demonstration software only. It has no login or access control and is not suitable for real patient data, production deployment, or clinical decision-making. Keep the local server private; consult qualified clinicians for medical decisions.
