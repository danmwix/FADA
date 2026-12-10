# FADA

FADA (Fetal Anomaly Detection Algorithm) is a web application prototype for prenatal ultrasound review. Clinicians can upload fetal brain or heart ultrasound images for AI-assisted analysis, while mothers can view clinician reports and request consultations. The application also includes separate clinician, mother, and administrator areas.

> **Important:** This is a research/demo project, not a medical device or diagnostic tool. AI output must not be used to make clinical decisions; a qualified clinician must review all findings.

## What it includes

- **React frontend:** registration, login, role-based dashboards, scan upload, reports, and consultation booking.
- **Django REST API:** authentication, scan and report management, audit logging, and chatbot endpoints.
- **AI inference code:** fetal brain classification with Grad-CAM and fetal heart classification. Model weights are not included in this repository.
- **Optional integrations:** Groq-powered chat and M-Pesa configuration. These require your own credentials; payment functionality may need additional provider setup.

## Project structure

```text
fada-project/
├── README.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example             # Safe configuration template
│   ├── fada/                    # Django settings and URL routing
│   ├── accounts/                # Users, roles, authentication, and audit logs
│   ├── core/                    # Core API and chatbot
│   ├── reports/                 # Reports, bookings, PDFs, and M-Pesa integration
│   ├── ultrasound/              # Scan upload and analysis API
│   └── ml/
│       ├── inference.py         # Shared inference entry point
│       ├── brain/               # Brain model and Grad-CAM code
│       └── heart/               # Heart model and model architecture code
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── public/                  # Static images and icons
    └── src/
        ├── components/
        ├── context/              # Authentication state
        ├── pages/                # Landing, login, registration, and dashboards
        ├── services/             # API client
        └── styles/
```

Uploaded scans, local environment files, model checkpoints, virtual environments, and installed packages are intentionally not part of the public source tree.

## Requirements

- Git
- Python 3.10 or newer
- Node.js 18 or newer (includes npm)
- MySQL server

The basic web application can be started without model checkpoints. To run scan inference, you must also install compatible machine-learning dependencies and obtain the model files separately:

- Brain checkpoint: `backend/ml/brain/weights/best.pt`
- Heart checkpoints: `backend/ml/heart/models/weights/fold0_best_model.pth`, `fold1_best_model.pth`, and `fold2_best_model.pth`

These large files are excluded from Git. Do not add patient scans or checkpoints unless you have permission to publish them.

## Clone the project

Replace `<YOUR-USERNAME>` with the GitHub account that hosts the repository:

```bash
git clone https://github.com/<YOUR-USERNAME>/fada-project.git
cd fada-project
```

## Configure and run the backend

Create a MySQL database, for example in MySQL Workbench:

```sql
CREATE DATABASE fada_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

From the project root, create a virtual environment and install the backend packages:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

On macOS or Linux, activate the environment with `source .venv/bin/activate` and copy the template with `cp .env.example .env`.

Edit `backend/.env` and set your MySQL username and password. Generate a unique Django `SECRET_KEY` for your local environment. The Groq and M-Pesa keys can remain empty unless you configure those integrations. Never commit `.env` or paste credentials into source code.

Generate a Django secret from the active backend virtual environment with:

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Copy the printed value into `SECRET_KEY` in `backend/.env`.

Then, still inside `backend/`, run:

```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000/`. The Vite development server proxies API requests to this address.

## Configure and run the frontend

Open a second terminal at the project root:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000/` in your browser. The frontend's API client defaults to the local backend; if needed, set `VITE_API_URL` in a local frontend environment file to `http://127.0.0.1:8000/api`.

## Optional integrations

- **Groq chatbot:** Create a Groq API key and set `GROQ_API_KEY` in `backend/.env`.
- **M-Pesa:** Add your own sandbox or production credentials and callback URL in `backend/.env`. Do not use real payment credentials in a public repository.
- **AI scan analysis:** Install compatible PyTorch, torchvision, Pillow, NumPy, and Ultralytics packages, then place authorized model checkpoints in the paths listed above. The backend reports an error for analysis when a required checkpoint is missing.

## Notes

- Use only ultrasound images that you are authorized to process. The local `backend/media/` directory is ignored by Git because it can contain sensitive patient data.
- AI output is experimental and may be incorrect or incomplete. It is not a diagnosis and must be reviewed by a qualified clinician.
- No license file is included. Unless a license is added, public visibility does not grant permission to reuse the code or assets.
