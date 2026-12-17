import React, { useState, useEffect, useRef } from 'react';
import { geocodeLocations } from '../api';

export default function LocationAutocomplete({
  id,
  label,
  placeholder,
  value,
  onChange,
  onSelectLocation,
  required,
  rightAction,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const skipNextFetch = useRef(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
    if (!value || value.trim().length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await geocodeLocations(value);
        const indiaResults = results.filter((item) => !item.country || item.country.toLowerCase() === 'india');
        setSuggestions(indiaResults);
        setOpen(indiaResults.length > 0);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [value]);

  const handleSelect = (item) => {
    skipNextFetch.current = true;
    onChange(item.display_name);
    onSelectLocation?.(item);
    setSuggestions([]);
    setOpen(false);
  };

  return (
    <div className="field autocomplete-wrapper" ref={wrapperRef}>
      <label htmlFor={id}>
        {label} {loading && <span className="ac-loading">(searching...)</span>}
      </label>
      <div className="input-with-btn">
        <input
          id={id}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          autoComplete="off"
          required={required}
        />
        {rightAction}
      </div>
      {open && suggestions.length > 0 && (
        <ul className="autocomplete-list">
          {suggestions.map((item, idx) => (
            <li
              key={`${item.lat}-${item.lon}-${idx}`}
              className="autocomplete-item"
              onMouseDown={() => handleSelect(item)}
            >
              {item.display_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
