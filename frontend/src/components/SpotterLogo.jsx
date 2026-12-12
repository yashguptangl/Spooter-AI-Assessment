import React from 'react';

export default function SpotterLogo({ size = 28 }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="7" cy="9" r="5" fill="#fb7185" />
        <circle cx="7" cy="23" r="5" fill="#0d9488" />
        <circle cx="19" cy="23" r="5" fill="#bae6fd" />
        <circle cx="31" cy="23" r="5" fill="#bae6fd" />
      </svg>
      <span
        style={{
          fontWeight: 800,
          fontSize: '1.15rem',
          letterSpacing: '-0.03em',
          color: 'var(--text)',
        }}
      >
        spotter<span style={{ color: 'var(--accent)' }}>.ai</span>
      </span>
    </div>
  );
}
