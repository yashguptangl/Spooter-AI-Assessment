import React, { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';

const RISK_COLORS = {
  Low: '#22c55e',
  Moderate: '#eab308',
  High: '#f97316',
  Severe: '#ef4444',
  'No Travel': '#991b1b',
};

function FitBounds({ routes, previewOrigin, previewDest }) {
  const map = useMap();
  useEffect(() => {
    if (routes && routes.length > 0) {
      const allCoords = routes.flatMap((r) =>
        r.geometry.map(([lon, lat]) => [lat, lon])
      );
      if (allCoords.length > 0) {
        map.fitBounds(L.latLngBounds(allCoords), { padding: [40, 40] });
        return;
      }
    }
    if (previewOrigin && previewDest) {
      map.fitBounds(
        L.latLngBounds(
          [previewOrigin.lat, previewOrigin.lon],
          [previewDest.lat, previewDest.lon]
        ),
        { padding: [60, 60] }
      );
    } else if (previewOrigin) {
      map.flyTo([previewOrigin.lat, previewOrigin.lon], 10, { duration: 0.9 });
    } else if (previewDest) {
      map.flyTo([previewDest.lat, previewDest.lon], 10, { duration: 0.9 });
    }
  }, [routes, previewOrigin, previewDest, map]);
  return null;
}

export default function MapPanel({
  routes,
  selectedRouteId,
  onSelectRoute,
  heatmap,
  forecastHour,
  setForecastHour,
  isPlaying,
  setIsPlaying,
  showHeatmap,
  setShowHeatmap,
  previewOrigin,
  previewDest,
  departureTime,
  checkpointsEnabled = true,
  setCheckpointsEnabled,
}) {
  const selectedRoute =
    routes?.find((r) => r.id === selectedRouteId) || routes?.[0] || null;
  const corridorPoints = new Set(
    selectedRoute?.checkpoints?.map((point) => `${point.lat.toFixed(3)}:${point.lon.toFixed(3)}`) || []
  );
  const corridorHeatmap = heatmap?.filter((point) =>
    corridorPoints.has(`${point.lat.toFixed(3)}:${point.lon.toFixed(3)}`)
  );

  return (
    <div className="map-area">
      {setCheckpointsEnabled && (
        <label className="map-checkpoint-toggle">
          <span>Checkpoints</span>
          <input type="checkbox" checked={checkpointsEnabled} onChange={(e) => setCheckpointsEnabled(e.target.checked)} />
          <b>{checkpointsEnabled ? 'On' : 'Off'}</b>
        </label>
      )}
      <MapContainer
        center={[22.5937, 78.9629]}
        zoom={5}
        className="map-container"
        preferCanvas={true}
      >
        <TileLayer
          attribution="Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC, (c) OpenStreetMap contributors"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
        />

        <FitBounds
          routes={routes}
          previewOrigin={previewOrigin}
          previewDest={previewDest}
        />

        {/* Origin & Destination Preview Markers */}
        {previewOrigin && (
          <CircleMarker
            center={[previewOrigin.lat, previewOrigin.lon]}
            radius={9}
            pathOptions={{
              color: '#ffffff',
              weight: 2.5,
              fillColor: '#14b8a6',
              fillOpacity: 1,
            }}
          >
            <Popup>
              <strong>Start</strong>
              <div>{previewOrigin.display_name}</div>
            </Popup>
          </CircleMarker>
        )}

        {previewDest && (
          <CircleMarker
            center={[previewDest.lat, previewDest.lon]}
            radius={9}
            pathOptions={{
              color: '#ffffff',
              weight: 2.5,
              fillColor: '#f43f5e',
              fillOpacity: 1,
            }}
          >
            <Popup>
              <strong>Finish</strong>
              <div>{previewDest.display_name}</div>
            </Popup>
          </CircleMarker>
        )}

        {/* 0-48h Weather Heatmap along the trip corridor (layered smooth halos) */}
        {showHeatmap &&
          corridorHeatmap?.map((pt, idx) => {
            const hourData = pt.hours?.[forecastHour] || pt.hours?.[0];
            if (!hourData) return null;
            const color = RISK_COLORS[hourData.risk_level] || '#22c55e';
            const outerRadius = 22 + hourData.risk_score * 7;
            const innerRadius = 11 + hourData.risk_score * 3.5;
            return (
              <React.Fragment key={`heat-${idx}`}>
                <CircleMarker
                  center={[pt.lat, pt.lon]}
                  radius={outerRadius}
                  pathOptions={{
                    color: 'transparent',
                    fillColor: color,
                    fillOpacity: 0.16,
                  }}
                  interactive={false}
                />
                <CircleMarker
                  center={[pt.lat, pt.lon]}
                  radius={innerRadius}
                  pathOptions={{
                    color: 'transparent',
                    fillColor: color,
                    fillOpacity: 0.34,
                  }}
                  interactive={false}
                />
              </React.Fragment>
            );
          })}

        {/* Render all 3 routes */}
        {routes?.map((route) => {
          const isSelected = route.id === selectedRoute?.id;
          const positions = route.geometry.map(([lon, lat]) => [lat, lon]);
          const routeColor = route.recommended
            ? '#38bdf8'
            : isSelected
            ? '#a78bfa'
            : '#64748b';

          return (
            <Polyline
              key={route.id}
              positions={positions}
              pathOptions={{
                color: routeColor,
                weight: isSelected ? 6 : 3.5,
                opacity: isSelected ? 0.95 : 0.55,
                dashArray: isSelected ? undefined : '6 6',
              }}
              eventHandlers={{
                click: () => onSelectRoute(route.id),
              }}
            />
          );
        })}

        {/* Render numbered checkpoints for selected route */}
        {checkpointsEnabled && selectedRoute?.checkpoints?.map((cp, idx) => {
          const color = RISK_COLORS[cp.risk_level] || '#22c55e';
          const etaLocal = new Date(cp.eta).toLocaleString([], {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: '2-digit',
          });
          const icon = L.divIcon({
            className: 'custom-cp-marker',
            html: `<div style="background:${color};color:#fff;border:2px solid #fff;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.45);">${idx + 1}</div>`,
            iconSize: [22, 22],
            iconAnchor: [11, 11],
          });

          return (
            <Marker
              key={`cp-${selectedRoute.id}-${idx}`}
              position={[cp.lat, cp.lon]}
              icon={icon}
            >
              <Popup>
                <div style={{ minWidth: 210, fontSize: '0.82rem', color: '#0f172a', lineHeight: 1.45 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>Checkpoint #{idx + 1}</strong>
                    <span style={{ background: color, color: '#fff', padding: '1px 7px', borderRadius: 99, fontSize: '0.72rem', fontWeight: 700 }}>
                      {cp.risk_level}
                    </span>
                  </div>
                  <div><strong>Distance:</strong> {cp.mile} mi from start</div>
                  <div><strong>Expected ETA:</strong> {etaLocal}</div>
                  <hr style={{ margin: '5px 0', borderColor: '#e2e8f0' }} />
                  <div><strong>Wind:</strong> {cp.weather?.wind_mph} mph</div>
                  <div><strong>Rain:</strong> {cp.weather?.rain_in_hr} in/hr</div>
                  <div><strong>Snow:</strong> {cp.weather?.snow_in_hr} in/hr</div>
                  <div><strong>Temp:</strong> {cp.weather?.temp_f} °F</div>
                  {cp.reasons?.length > 0 && (
                    <div style={{ marginTop: 5, padding: '4px 6px', background: '#f1f5f9', borderRadius: 5, fontSize: '0.76rem', color: '#334155' }}>
                      {cp.reasons.join('; ')}
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* During corridor playback, project one truck position onto the closest ETA checkpoint. */}
        {checkpointsEnabled && (isPlaying || forecastHour > 0) && selectedRoute?.checkpoints?.length > 0 && (() => {
          const departureMs = departureTime ? new Date(departureTime).getTime() : Date.now();
          const targetMs = departureMs + forecastHour * 3600000;
          const projected = selectedRoute.checkpoints.reduce((closest, cp) => {
            const distance = Math.abs(new Date(cp.eta).getTime() - targetMs);
            return distance < closest.distance ? { cp, distance } : closest;
          }, { cp: selectedRoute.checkpoints[0], distance: Infinity }).cp;
          const projectedHours = Math.max(1, forecastHour);
          const truckIcon = L.divIcon({
            className: 'projected-truck-marker',
            html: `<div style="display:flex;align-items:center;gap:4px;filter:drop-shadow(0 2px 5px rgba(0,0,0,.55));"><span style="font-size:20px;line-height:1;">🚚</span><b style="background:#0f172a;color:#fff;border:1px solid #fff;border-radius:8px;padding:3px 6px;font-size:10px;white-space:nowrap;">+${projectedHours}h</b></div>`,
            iconSize: [58, 28],
            iconAnchor: [12, 14],
          });
          return <Marker position={[projected.lat, projected.lon]} icon={truckIcon}><Popup>Projected truck position · +{projectedHours}h<br />Checkpoint at {projected.mile} mi<br />{projected.risk_level} risk</Popup></Marker>;
        })()}
      </MapContainer>

      {/* 0-48 Hour Forecast Heatmap Slider */}
      {corridorHeatmap && corridorHeatmap.length > 0 && (
        <div className="heatmap-bar">
          <div className="heatmap-bar-top">
            <strong>
              Corridor Weather Heatmap: +{forecastHour}h (
              {new Date(
                (departureTime ? new Date(departureTime).getTime() : Date.now()) +
                  forecastHour * 3600000
              ).toLocaleString([], {
                day: 'numeric',
                month: 'short',
                hour: 'numeric',
                minute: '2-digit',
              })}
              )
            </strong>
            <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showHeatmap}
                onChange={(e) => setShowHeatmap(e.target.checked)}
              />
              Show Heatmap
            </label>
          </div>

          <div className="heatmap-controls">
            <button
              type="button"
              className="play-btn"
              onClick={() => setIsPlaying((p) => !p)}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <input
              type="range"
              min={0}
              max={48}
              value={forecastHour}
              onChange={(e) => {
                setIsPlaying(false);
                setForecastHour(Number(e.target.value));
              }}
            />
            <span style={{ minWidth: 36, textAlign: 'right', fontSize: '0.8rem' }}>
              {forecastHour}h
            </span>
          </div>

          <div className="legend-strip">
            {Object.entries(RISK_COLORS).map(([label, color]) => (
              <span key={label}>
                <span className="legend-dot" style={{ background: color }} />
                {label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
