import React from 'react';
import { Clock, MapPin, ShieldCheck, AlertTriangle, CalendarCheck } from 'lucide-react';

function formatDuration(minutes) {
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hrs}h ${mins}m`;
}

function formatDateTime(dateObj) {
  return dateObj.toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const RISK_BG = {
  Low: 'rgba(34, 197, 94, 0.16)',
  Moderate: 'rgba(234, 179, 8, 0.18)',
  High: 'rgba(249, 115, 22, 0.2)',
  Severe: 'rgba(239, 68, 68, 0.22)',
  'No Travel': 'rgba(153, 27, 27, 0.35)',
};

const RISK_TEXT = {
  Low: '#4ade80',
  Moderate: '#facc15',
  High: '#fb923c',
  Severe: '#f87171',
  'No Travel': '#fca5a5',
};

export default function RouteCards({
  routes,
  selectedRouteId,
  onSelectRoute,
  departureTime,
}) {
  if (!routes || routes.length === 0) return null;

  const depDate = departureTime ? new Date(departureTime) : new Date();

  return (
    <div className="routes-list">
      {routes.map((route) => {
        const isSelected = route.id === selectedRouteId;
        const { summary } = route;
        const arrivalDate = new Date(depDate.getTime() + route.duration_minutes * 60000);

        return (
          <div
            key={route.id}
            className={`route-card ${route.recommended ? 'recommended-card' : ''} ${
              isSelected ? 'selected' : ''
            }`}
            onClick={() => onSelectRoute(route.id)}
          >
            <div className="route-card-header">
              <span className="route-title">
                #{route.recommendation_rank} {route.name}
              </span>
              {route.recommended && (
                <span className="badge-recommended">
                  <ShieldCheck size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                  Recommended
                </span>
              )}
            </div>

            <div className="route-meta">
              <span>
                <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                {route.distance_miles} mi
              </span>
              <span>
                <Clock size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                {formatDuration(route.duration_minutes)}
              </span>
              <span>Avg Risk: {summary.avg_risk_score}/5</span>
            </div>

            <div className="route-eta-box">
              <div>
                <span className="eta-label">Departs:</span> {formatDateTime(depDate)}
              </div>
              <div>
                <CalendarCheck size={12} style={{ verticalAlign: 'middle', marginRight: 4, color: 'var(--accent-bright)' }} />
                <span className="eta-label">ETA:</span> <strong>{formatDateTime(arrivalDate)}</strong>
              </div>
            </div>

            <div className="risk-pills">
              {summary.no_travel_miles > 0 && (
                <span
                  className="risk-pill"
                  style={{ background: RISK_BG['No Travel'], color: RISK_TEXT['No Travel'] }}
                >
                  <AlertTriangle size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} />
                  No Travel: {summary.no_travel_miles} mi
                </span>
              )}
              {summary.severe_miles > 0 && (
                <span
                  className="risk-pill"
                  style={{ background: RISK_BG.Severe, color: RISK_TEXT.Severe }}
                >
                  Severe: {summary.severe_miles} mi
                </span>
              )}
              {summary.high_miles > 0 && (
                <span
                  className="risk-pill"
                  style={{ background: RISK_BG.High, color: RISK_TEXT.High }}
                >
                  High: {summary.high_miles} mi
                </span>
              )}
              {summary.moderate_miles > 0 && (
                <span
                  className="risk-pill"
                  style={{ background: RISK_BG.Moderate, color: RISK_TEXT.Moderate }}
                >
                  Mod: {summary.moderate_miles} mi
                </span>
              )}
              <span
                className="risk-pill"
                style={{ background: RISK_BG.Low, color: RISK_TEXT.Low }}
              >
                Low: {summary.low_miles} mi
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
