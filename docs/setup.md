# Local Setup

This app is local-only for V1. Do not deploy it to Vercel, Render, Azure or any other host.

## Prerequisites

- Python 3.11 or later
- Node.js 20 or later
- A Supabase project with access to the SQL Editor and database connection string

## Backend Environment

1. Copy `backend/.env.example` to `backend/.env`.
2. Fill in `DATABASE_URL` with your Supabase Postgres connection string.
3. Fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` if backend Supabase API access is required later.
4. Keep `ALLOWED_ORIGINS=http://localhost:5173`.

## Frontend Environment

1. Copy `frontend/.env.example` to `frontend/.env`.
2. Keep `VITE_API_BASE_URL=http://localhost:8000` for local V1.

## Database Migration

Run `backend/migrations/001_init.sql` in the Supabase SQL Editor.

This creates upload, staging, comparison, permanent GL, anomaly, review, manual flag, learning and analytical review tables.

## Next Commands

After dependencies are installed:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

If `pip install -r requirements.txt` hangs while preparing NumPy or pandas metadata, stop it with `Ctrl+C`, remove the partially-created virtual environment, recreate it, and rerun the install from `C:\Users\Philip\Downloads\AnomalyDetection\backend`. This usually means pip was trying to build an old scientific package from source instead of downloading a Python 3.14 wheel.

```powershell
cd frontend
npm install
npm run dev
```

Generate sample data after backend dependencies are installed:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python scripts\generate_synthetic_gl.py
```
