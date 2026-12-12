import React, { useState, useEffect } from 'react';
import {
  Truck,
  Sun,
  Moon,
  Bell,
  Map as MapIcon,
  ShieldAlert,
  Clock,
  Route,
  Weight,
  Gauge,
  Home,
} from 'lucide-react';
import { analyzeRoutes } from './api';
import TripForm from './components/TripForm';
import RouteCards from './components/RouteCards';
import TripTimeline from './components/TripTimeline';
import MapPanel from './components/MapPanel';
import LandingPage from './components/LandingPage';
import SpotterLogo from './components/SpotterLogo';
import RiskRulesPage from './components/RiskRulesPage';

function defaultDepartureLocal() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function toPounds(value, unit) {
  const num = Number(value) || 0;
  if (unit === 'kg') return Math.round(num * 2.20462);
  if (unit === 'tons') return Math.round(num * 2000);
  return num;
}

export default function App() {
  const [form, setForm] = useState({
    origin: 'Chicago, IL',
    destination: 'Denver, CO',
    departure_time: defaultDepartureLocal(),
    load_weight: 35000,
    weight_unit: 'lb',
    interval_miles: 25,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);

  const [forecastHour, setForecastHour] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [page, setPage] = useState('landing');
  const [activeTab, setActiveTab] = useState('routes');
  const [previewOrigin, setPreviewOrigin] = useState(null);
  const [previewDest, setPreviewDest] = useState(null);
  const [checkpointsEnabled, setCheckpointsEnabled] = useState(true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setForecastHour((h) => (h >= 48 ? 0 : h + 1));
    }, 350);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setIsPlaying(false);
    setForecastHour(0);

    try {
      const isoDeparture = new Date(form.departure_time).toISOString();
      const loadWeightLb = toPounds(form.load_weight, form.weight_unit);
      const data = await analyzeRoutes({
        origin: form.origin,
        destination: form.destination,
        departure_time: isoDeparture,
        load_weight: loadWeightLb,
        interval_miles: Number(form.interval_miles),
      });
      setResult(data);
      setPreviewOrigin(data.origin);
      setPreviewDest(data.destination);
      const rec = data.routes.find((r) => r.recommended) || data.routes[0];
      setSelectedRouteId(rec?.id || null);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const recommendedRoute = result?.routes?.find((r) => r.recommended) || result?.routes?.[0];

  if (page === 'landing') {
    return (
      <LandingPage
        onLaunchApp={() => setPage('dashboard')}
        theme={theme}
        setTheme={setTheme}
      />
    );
  }

  return (
    <div className="saas-layout">
      {/* Left SaaS Sidebar */}
      <aside className="nav-sidebar">
        <div>
          <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setPage('landing')}>
            <SpotterLogo size={26} />
          </div>

          <nav className="nav-links">
            <button
              type="button"
              className="nav-item"
              onClick={() => setPage('landing')}
            >
              <Home size={16} />
              <span>Home</span>
            </button>
            <button type="button" className={`nav-item ${page === 'dashboard' ? 'active' : ''}`} onClick={() => setPage('dashboard')}>
              <MapIcon size={16} />
              <span>Route Planner</span>
            </button>
            <button
              type="button"
              className={`nav-item ${page === 'risk-rules' ? 'active' : ''}`}
              onClick={() => setPage('risk-rules')}
            >
              <ShieldAlert size={16} />
              <span>Weather Risk Rules</span>
            </button>
            <button
              type="button"
              className="nav-item"
              onClick={() => setShowHeatmap((s) => !s)}
            >
              <Gauge size={16} />
              <span>{showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}</span>
            </button>
            <button
              type="button"
              className="nav-item"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </nav>
        </div>

        <div className="user-profile-card">
          <div className="avatar">FD</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>Fleet Dispatch</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Weather Operations</div>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="main-workspace">
        <header className="top-navbar">
          <div className="welcome-block">
            <h1>Weather-Aware Truck Routing</h1>
            <p>Real-time corridor weather risk, load-weight rules & 48h forecast</p>
          </div>

          <div className="navbar-actions">
            <button
              type="button"
              className="icon-btn"
              title="Weather Alerts"
              onClick={() =>
                alert(
                  recommendedRoute
                    ? `Safest Route: ${recommendedRoute.name} (Max Risk: ${recommendedRoute.summary.max_risk_level})`
                    : 'Enter a trip to see live weather alerts.'
                )
              }
            >
              <Bell size={15} />
            </button>
            <button
              type="button"
              className="theme-toggle"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title="Toggle Light/Dark Theme"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </header>

        {page === 'risk-rules' ? (
          <RiskRulesPage
            onBack={() => setPage('dashboard')}
            result={result}
            checkpointsEnabled={checkpointsEnabled}
            setCheckpointsEnabled={setCheckpointsEnabled}
            mapProps={{
              routes: result?.routes,
              selectedRouteId,
              onSelectRoute: setSelectedRouteId,
              heatmap: result?.heatmap,
              forecastHour,
              setForecastHour,
              isPlaying,
              setIsPlaying,
              showHeatmap,
              setShowHeatmap,
              previewOrigin,
              previewDest,
              departureTime: result?.departure_time,
              setCheckpointsEnabled,
            }}
          />
        ) : <>
        {/* Quick Statistics Strip — only show after a route analysis result exists. */}
        {result && <section className="stats-strip">
          <div className="stat-card">
            <div className="stat-icon">
              <Weight size={16} />
            </div>
            <div>
              <div className="stat-label">Active Load</div>
              <div className="stat-value">
                {Number(form.load_weight || 0).toLocaleString()} {form.weight_unit}
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <Route size={16} />
            </div>
            <div>
              <div className="stat-label">Safest Distance</div>
              <div className="stat-value">
                {recommendedRoute ? `${recommendedRoute.distance_miles} mi` : '—'}
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <Clock size={16} />
            </div>
            <div>
              <div className="stat-label">Est. Travel Time</div>
              <div className="stat-value">
                {recommendedRoute
                  ? `${Math.floor(recommendedRoute.duration_minutes / 60)}h ${Math.round(
                      recommendedRoute.duration_minutes % 60
                    )}m`
                  : '—'}
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <ShieldAlert size={16} />
            </div>
            <div>
              <div className="stat-label">Max Corridor Risk</div>
              <div className="stat-value">
                {recommendedRoute ? recommendedRoute.summary.max_risk_level : '—'}
              </div>
            </div>
          </div>
        </section>}

        {/* Planner + Map Split */}
        <div className="dashboard-grid">
          <aside className="planner-panel">
            <TripForm
              form={form}
              setForm={(updater) => {
                setForm(updater);
                setResult(null);
                setSelectedRouteId(null);
                setError('');
                setIsPlaying(false);
              }}
              onSubmit={handleSubmit}
              loading={loading}
              onOriginSelect={(loc) => {
                setPreviewOrigin(loc);
                setResult(null);
                setSelectedRouteId(null);
              }}
              onDestinationSelect={(loc) => {
                setPreviewDest(loc);
                setResult(null);
                setSelectedRouteId(null);
              }}
            />

            {error && <div className="error-box">{error}</div>}

            {result?.routes && (
              <div className="planner-tabs">
                <button
                  type="button"
                  className={`planner-tab ${activeTab === 'routes' ? 'active' : ''}`}
                  onClick={() => setActiveTab('routes')}
                >
                  Routes ({result.routes.length})
                </button>
                <button
                  type="button"
                  className={`planner-tab ${activeTab === 'timeline' ? 'active' : ''}`}
                  onClick={() => setActiveTab('timeline')}
                >
                  Trip Timeline
                </button>
              </div>
            )}

            {activeTab === 'routes' && (
              <RouteCards
                routes={result?.routes}
                selectedRouteId={selectedRouteId}
                onSelectRoute={setSelectedRouteId}
                departureTime={result?.departure_time}
              />
            )}

            {activeTab === 'timeline' && (
              <TripTimeline
                route={
                  result?.routes?.find((r) => r.id === selectedRouteId) ||
                  result?.routes?.[0]
                }
                departureTime={result?.departure_time}
              />
            )}
          </aside>

          <MapPanel
            routes={result?.routes}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
            heatmap={result?.heatmap}
            forecastHour={forecastHour}
            setForecastHour={setForecastHour}
            isPlaying={isPlaying}
            setIsPlaying={setIsPlaying}
            showHeatmap={showHeatmap}
            setShowHeatmap={setShowHeatmap}
            checkpointsEnabled={checkpointsEnabled}
            setCheckpointsEnabled={setCheckpointsEnabled}
            previewOrigin={previewOrigin}
            previewDest={previewDest}
            departureTime={result?.departure_time}
          />
        </div>
        </>}
      </div>
    </div>
  );
}
