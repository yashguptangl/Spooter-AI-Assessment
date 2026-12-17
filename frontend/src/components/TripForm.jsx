import React, { useState } from 'react';
import { Navigation, Loader2, LocateFixed } from 'lucide-react';
import LocationAutocomplete from './LocationAutocomplete';

const PRESETS = [
  { label: 'New Delhi → Mumbai', origin: 'New Delhi, India', destination: 'Mumbai, Maharashtra, India' },
  { label: 'Bengaluru → Hyderabad', origin: 'Bengaluru, Karnataka, India', destination: 'Hyderabad, Telangana, India' },
  { label: 'Kolkata → Chennai', origin: 'Kolkata, West Bengal, India', destination: 'Chennai, Tamil Nadu, India' },
];

function toLocalInputString(date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

export default function TripForm({
  form,
  setForm,
  onSubmit,
  loading,
  onOriginSelect,
  onDestinationSelect,
}) {
  const [locating, setLocating] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const coords = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
        setForm((prev) => ({ ...prev, origin: coords }));
        onOriginSelect?.({ display_name: `My Location (${coords})`, lat, lon });
        setLocating(false);
      },
      () => {
        alert('Unable to retrieve your current location. Please allow location access.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const setQuickDeparture = (hoursOffset, tomorrow8am = false) => {
    const now = new Date();
    if (tomorrow8am) {
      now.setDate(now.getDate() + 1);
      now.setHours(8, 0, 0, 0);
    } else {
      now.setHours(now.getHours() + hoursOffset);
    }
    setForm((prev) => ({ ...prev, departure_time: toLocalInputString(now) }));
  };

  return (
    <form className="form-card" onSubmit={onSubmit}>
      <LocationAutocomplete
        id="origin"
        label="From"
        placeholder="e.g. New Delhi, India"
        value={form.origin}
        onChange={(val) => setForm((prev) => ({ ...prev, origin: val }))}
        onSelectLocation={onOriginSelect}
        required
        rightAction={
          <button
            type="button"
            className="locate-btn"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            title="Use my current active location"
          >
            <LocateFixed size={14} />
            {locating ? '...' : 'GPS'}
          </button>
        }
      />

      <LocationAutocomplete
        id="destination"
        label="To"
        placeholder="Search an Indian city or address"
        value={form.destination}
        onChange={(val) => setForm((prev) => ({ ...prev, destination: val }))}
        onSelectLocation={onDestinationSelect}
        required
      />

      <div className="presets">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="preset-btn"
            onClick={() =>
              setForm((prev) => ({ ...prev, origin: p.origin, destination: p.destination }))
            }
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="departure_time">Departure Date & Time (Local)</label>
        <input
          id="departure_time"
          type="datetime-local"
          value={form.departure_time}
          onChange={handleChange('departure_time')}
          required
        />
        <div className="quick-time-row">
          <button type="button" className="preset-btn" onClick={() => setQuickDeparture(0)}>
            Now
          </button>
          <button type="button" className="preset-btn" onClick={() => setQuickDeparture(2)}>
            +2 Hours
          </button>
          <button type="button" className="preset-btn" onClick={() => setQuickDeparture(0, true)}>
            Tomorrow 8 AM
          </button>
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="load_weight">Load Weight</label>
          <div className="input-with-btn">
            <input
              id="load_weight"
              type="number"
              min="0"
              step="100"
              value={form.load_weight}
              onChange={handleChange('load_weight')}
              required
            />
            <select
              aria-label="Weight unit"
              value={form.weight_unit}
              onChange={handleChange('weight_unit')}
            >
              <option value="lb">lb</option>
              <option value="kg">kg</option>
              <option value="tons">tons</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="interval_miles">Weather Check</label>
          <select
            id="interval_miles"
            value={form.interval_miles}
            onChange={handleChange('interval_miles')}
          >
            <option value={10}>Every 10 miles</option>
            <option value={25}>Every 25 miles</option>
            <option value={50}>Every 50 miles</option>
          </select>
        </div>
      </div>

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? (
          <>
            <Loader2 size={16} className="spin" /> Analyzing 3 Routes...
          </>
        ) : (
          <>
            <Navigation size={16} /> Find Safest Route
          </>
        )}
      </button>
    </form>
  );
}
