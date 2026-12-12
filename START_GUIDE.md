# Start Guide, Supabase DB Setup & API Routes Reference

## 1. How to Start the Backend (Django REST Framework)

Open a terminal in the project root (`d:\Spooter Assessment`):

```powershell
cd backend
.\.venv\Scripts\activate
python manage.py migrate
python manage.py runserver 8000
```

The backend API will run at: `http://127.0.0.1:8000`

---

## 2. How to Connect Real Database (Supabase PostgreSQL)

1. Go to [Supabase](https://supabase.com) → Create a project → **Project Settings → Database → Connection String (URI)**.
2. Copy `backend/.env.example` to `backend/.env`:
   ```powershell
   copy backend\.env.example backend\.env
   ```
3. Paste your Supabase PostgreSQL URI into `backend/.env`:
   ```env
   DATABASE_URL=postgresql://postgres.YOUR_PROJECT_REF:YOUR_PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require
   ```
4. Run migrations to create the `routing_tripsearch` table in Supabase:
   ```powershell
   cd backend
   .\.venv\Scripts\python manage.py migrate
   ```
*(If `DATABASE_URL` is not set, Django automatically uses local SQLite `backend/db.sqlite3`.)*

---

## 3. How to Start the Frontend (React.js + Vite)

Requires **Node.js 18+** installed on your machine. Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend will run at: `http://localhost:5173` (Vite automatically proxies `/api/*` to `http://127.0.0.1:8000`).

---

## 4. API Routes Reference (Kaun Sa Route Kya Karta Hai)

| Method | Endpoint | Kya Karta Hai (Purpose) |
| :--- | :--- | :--- |
| `GET` | `/api/health/` | **Health Check** — Confirms the Django backend is running and returns `{"status": "ok"}`. |
| `GET` | `/api/geocode/?q=Chicago` | **Location Search / Geocoding** — Calls OpenStreetMap Nominatim to convert a city/address into latitude & longitude candidates. |
| `POST` | `/api/routes/analyze/` | **Main Route & Weather Engine** — Takes `origin`, `destination`, `departure_time`, `load_weight`, and `interval_miles` (`10`, `25`, or `50`).<br>1. Geocodes origin & destination.<br>2. Fetches **3 alternative routes** from OSRM.<br>3. Samples checkpoints every 10/25/50 miles with **ETA**.<br>4. Fetches **Open-Meteo** hourly weather for each checkpoint's ETA.<br>5. Applies **Wind/Rain/Snow + Load Weight** risk rules.<br>6. Ranks & recommends the safest route.<br>7. Builds **0–48h corridor heatmap** data.<br>8. Saves the trip summary to the database (`TripSearch`). |
| `GET` | `/api/trips/history/` | **Saved Trip History** — Returns the 10 most recent analyzed trips stored in PostgreSQL (Supabase) or SQLite. |
