# LoadGrid — Weather-Aware Truck Routing

A full-stack **React.js + Django REST Framework** web application that helps truck drivers choose the safest route based on **real-time weather forecasts, truck load weight, and travel time**.

## Features

- **Trip Inputs**: Origin & destination (geocoded via OpenStreetMap Nominatim), departure date/time, truck load weight (lb), and checkpoint sampling interval (**10, 25, or 50 miles**).
- **3 Alternative Routes**: Generated via **OSRM** (`router.project-osrm.org`), with automatic via-point fallback if fewer than 3 highway alternatives exist.
- **ETA-Based Weather Sampling**: Computes estimated arrival time at every checkpoint and queries **Open-Meteo** hourly forecasts (`wind_speed_10m`, `rain`, `snowfall`, `temperature_2m`).
- **Exact Risk & Load Rules**:
  - **Wind**: `<25` Low, `25–34` Moderate, `35–44` High, `45–54` Severe, `≥55` No Travel
  - **Rain**: `<0.10` Low, `0.10–0.25` Moderate, `0.25–0.50` High, `0.50–1.00` Severe, `>1.00` No Travel (in/hr)
  - **Snow**: `<0.5` Low, `0.5–1.0` Moderate, `1.0–2.0` High, `2.0–3.0` Severe, `>3.0` No Travel (in/hr)
  - **Load Rules**:
    - `≥55 mph` → **No Travel** for any load
    - `45–54 mph` + `>30,000 lb` → **No Travel**
    - `35–44 mph` + `>40,000 lb` → **Severe**
- **Route Recommendation**: Ranks routes by: (1) Fewest No Travel miles, (2) Fewest Severe miles, (3) Fewest High miles, (4) Lowest average risk, (5) Shortest travel time.
- **Interactive Map & 0–48h Heatmap**: Displays all 3 routes, color-coded checkpoints with ETA/weather popups, and a **0–48 hour corridor weather heatmap** with a forecast slider and Play/Pause animation.

---

## Project Structure

```text
├── backend/
│   ├── config/          # Django project settings & URLs
│   ├── routing/         # DRF API & services (risk, geocoding, osrm, geometry, weather)
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # TripForm, RouteCards, MapPanel
│   │   ├── api.js
│   │   ├── App.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Local Setup

### 1. Backend (Django REST Framework)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Run backend unit tests:
```bash
python manage.py test
```

### 2. Frontend (React + Vite)

Requires **Node.js 18+**:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Deployment Notes

- **Backend**: Deploy `backend/` to Render, Railway, or Fly.io with `gunicorn config.wsgi:application`. Set `DEBUG=False`, `SECRET_KEY`, and `ALLOWED_HOSTS`.
- **Frontend**: Deploy `frontend/` to Vercel or Netlify (`npm run build` → `dist/`). Set `VITE_API_BASE_URL=https://your-backend-url.com/api`.
