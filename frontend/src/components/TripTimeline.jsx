import React from 'react';
import { Flag, AlertTriangle, Navigation } from 'lucide-react';

const RISK_COLORS = {
  Low: '#22c55e',
  Moderate: '#eab308',
  High: '#f97316',
  Severe: '#ef4444',
  'No Travel': '#991b1b',
};

function formatShortTime(isoStr) {
  return new Date(isoStr).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function TripTimeline({ route, departureTime }) {
  if (!route || !route.checkpoints || route.checkpoints.length === 0) return null;

  const depDate = departureTime ? new Date(departureTime) : new Date();
  const arrDate = new Date(depDate.getTime() + route.duration_minutes * 60000);

  return (
    <div className="timeline-card">
      <div className="timeline-header">
        <Navigation size={14} color="var(--accent-bright)" />
        <span>Live Trip Timeline — {route.name}</span>
      </div>

      <div className="timeline-list">
        <div className="timeline-item">
          <div className="timeline-dot" style={{ background: 'var(--accent)' }} />
          <div className="timeline-content">
            <div className="timeline-title">Departure (Mile 0)</div>
            <div className="timeline-sub">{formatShortTime(depDate.toISOString())}</div>
          </div>
        </div>

        {route.checkpoints.slice(1, -1).map((cp, idx) => {
          const color = RISK_COLORS[cp.risk_level] || '#22c55e';
          const isSevere = cp.risk_level === 'Severe' || cp.risk_level === 'No Travel';

          return (
            <div
              key={`${cp.mile}-${idx}`}
              className={`timeline-item ${isSevere ? 'timeline-alert' : ''}`}
            >
              <div className="timeline-dot" style={{ background: color }} />
              <div className="timeline-content">
                <div className="timeline-title">
                  <span>
                    CP #{idx + 1} • {cp.mile} mi
                  </span>
                  <span className="timeline-badge" style={{ background: color }}>
                    {isSevere && <AlertTriangle size={10} style={{ marginRight: 2 }} />}
                    {cp.risk_level}
                  </span>
                </div>
                <div className="timeline-sub">
                  ETA: {formatShortTime(cp.eta)} • Wind {cp.weather?.wind_mph} mph
                  {cp.weather?.rain_in_hr > 0 ? ` • Rain ${cp.weather.rain_in_hr} in/hr` : ''}
                  {cp.weather?.snow_in_hr > 0 ? ` • Snow ${cp.weather.snow_in_hr} in/hr` : ''}
                </div>
              </div>
            </div>
          );
        })}

        <div className="timeline-item">
          <div className="timeline-dot" style={{ background: '#f43f5e' }} />
          <div className="timeline-content">
            <div className="timeline-title">
              <Flag size={12} style={{ marginRight: 4, color: '#f43f5e' }} />
              Estimated Arrival ({route.distance_miles} mi)
            </div>
            <div className="timeline-sub">{formatShortTime(arrDate.toISOString())}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
