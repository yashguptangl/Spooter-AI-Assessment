# Start Guide & API Routes Reference

## 1. Start the Backend (Django REST Framework)

Open a terminal in the project root (`D:\Spooter Assessment`):

```powershell
cd backend
.\.venv\Scripts\activate
python manage.py runserver 8000
```

The backend API runs at `http://127.0.0.1:8000`.

## 2. Start the Frontend (React.js + Vite)

Requires Node.js 18+:

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

## 3. API Routes Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health/` | Confirms the backend is running. |
| `GET` | `/api/geocode/?q=Chicago` | Searches locations through OpenStreetMap Nominatim. |
| `POST` | `/api/routes/analyze/` | Geocodes both locations, fetches three OSRM routes, samples ETA checkpoints, fetches Open-Meteo weather, applies load-aware risk rules, ranks routes, and returns heatmap data. |
