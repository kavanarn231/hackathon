# Offline-Capable AI Screening for Diabetic Retinopathy

A frontend-only healthcare screening workflow prototype built for a college hackathon. It demonstrates patient registration, fundus image upload, pending screening reports, and local history. **No AI analysis is connected, and the app does not provide a diagnosis.**

## Features

- Responsive login, dashboard, patient list, image upload, report, and screening history pages.
- Local patient and screening records stored in the browser with `localStorage`.
- Client-side form validation, image preview, filtering, and print-friendly reports.
- Bundled Bootstrap 5, Chart.js, and Font Awesome assets; no runtime network requests or external fonts.
- Fictional sample patients are added on first launch. Sample screenings and classification results are not created.

## Folder structure

```text
Diabetic_Retinopathy_Frontend/
├── index.html
├── dashboard.html
├── patients.html
├── upload.html
├── results.html
├── history.html
├── css/
│   ├── style.css
│   ├── dashboard.css
│   └── responsive.css
├── js/
│   ├── common.js
│   ├── auth.js
│   ├── dashboard.js
│   ├── patients.js
│   ├── upload.js
│   ├── results.js
│   └── history.js
└── assets/
    ├── images/retina-screening-logo.svg
    ├── icons/
    └── vendor/
        ├── bootstrap.min.css
        ├── bootstrap.bundle.min.js
        ├── chart.umd.min.js
        ├── css/fontawesome.min.css
        └── webfonts/
            ├── fa-solid-900.woff2
            ├── fa-regular-400.woff2
            ├── fa-brands-400.woff2
            ├── fa-v4compatibility.woff2
            ├── fa-solid-900.ttf
            ├── fa-regular-400.ttf
            ├── fa-brands-400.ttf
            └── fa-v4compatibility.ttf
```

## Run locally

1. Open the `Diabetic_Retinopathy_Frontend` folder in VS Code.
2. Start the folder's `index.html` with the Live Server extension.
3. Sign in with the demo credentials below. The bundled dependencies and local assets allow the app UI to work without internet access after the files are available on the device.

Demo login:

- Username: `admin`
- Password: `admin123`

This is a demonstration-only client-side check, **not real authentication**.

## Try the pages

1. Sign in and review the dashboard; the three fictional patients are available immediately.
2. Register a patient and test the live name/ID search and delete confirmation.
3. Create a screening by choosing a patient and uploading a JPG, JPEG, or PNG image (up to 5 MB).
4. Review the pending report, print it, and browse/filter it in Screening History.
5. To test the classification display hook from the browser console on a report page, call `setClassification("No DR")`, `setClassification("Mild DR")`, or `setClassification("Severe DR")`. This is a manual demo hook only; no prediction is performed.

## Local storage

| Key | Contents |
| --- | --- |
| `dr_patients` | Patient records, including generated ID, name, age, gender, contact, and registration date |
| `dr_screenings` | Screening ID, patient ID, date, image filename/optional preview, and classification (initially `Pending`) |
| `dr_session` | Demo sign-in flag (`active`) |

Use the browser developer tools to inspect or clear these keys. Logging out clears only `dr_session`; patient and screening demo data remain on the device.

## Connecting an AI result later

`js/results.js` exposes `setClassification("No DR")`, `setClassification("Mild DR")`, and `setClassification("Severe DR")`. After a verified result is available, an integration can call this function to update that screening's category in local storage and refresh its report. Replace the demo integration point with the real, appropriately validated workflow; do not treat browser-stored values as trusted clinical data. This project intentionally contains no model, backend, API calls, or generated predictions.

## Limitations and safety

- Frontend-only demo: no server, user accounts, access controls, or secure health-data handling.
- Do not enter real patient information. Browser local storage is not encrypted and may be cleared by the browser.
- Images over 1 MB are used for the current preview but are not retained as data URLs. Browser quota errors are reported and saving is retried without the image when possible.
- Classification is not connected; new screenings remain pending until the demonstration hook is called.
- Guidance is general information only. This tool is a screening aid and not a medical diagnosis. Consult a qualified ophthalmologist.
- For offline use, open the project using Live Server or another local web server; browsers may restrict some storage behavior when opening files directly with `file://`.
