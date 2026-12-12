import React from 'react';
import MapPanel from './MapPanel';

const rows = [
  ['Wind', '<25 mph', '25–34 mph', '35–44 mph', '45–54 mph', '≥55 mph'],
  ['Rain', '<0.10 in/hr', '0.10–0.25', '0.25–0.50', '0.50–1.00', '>1.00'],
  ['Snow', '<0.5 in/hr', '0.5–1.0', '1.0–2.0', '2.0–3.0', '>3.0'],
];

export default function RiskRulesPage({ onBack, result, checkpointsEnabled, setCheckpointsEnabled, mapProps }) {
  const route = result?.routes?.find((item) => item.recommended) || result?.routes?.[0];
  return (
    <div className="risk-page">
      <div className="risk-page-header">
        <div>
          <button type="button" className="text-button" onClick={onBack}>← Route Planner</button>
          <h2>Weather Risk Rules</h2>
          <p>Thresholds are evaluated at every sampled checkpoint using the truck’s projected ETA.</p>
        </div>
        <label className="toggle-card">
          <span>Checkpoints</span>
          <input type="checkbox" checked={checkpointsEnabled} onChange={(e) => setCheckpointsEnabled(e.target.checked)} />
          <strong>{checkpointsEnabled ? 'On' : 'Off'}</strong>
        </label>
      </div>

      <section className="risk-panel">
        <h3>Base Weather Risk Thresholds</h3>
        <div className="risk-table-wrap"><table className="risk-table"><thead><tr><th>Condition</th><th>Low</th><th>Moderate</th><th>High</th><th>Severe</th><th>No Travel</th></tr></thead><tbody>{rows.map((row) => <tr key={row[0]}>{row.map((cell, i) => <td key={cell} className={i === 0 ? 'condition' : `risk-${i}`}>{cell}</td>)}</tr>)}</tbody></table></div>
      </section>

      <div className="risk-grid">
        <section className="risk-panel"><h3>Load Weight Escalation Rules</h3><ul className="rule-list"><li><b>≥55 mph</b><span>Any load → <em>No Travel</em></span></li><li><b>45–54 mph</b><span>+ &gt;30,000 lb → <em>No Travel</em></span></li><li><b>35–44 mph</b><span>+ &gt;40,000 lb → <em>Severe</em></span></li></ul></section>
        <section className="risk-panel"><h3>Route Recommendation Priority</h3><ol className="priority-list"><li>Avoid No Travel miles <small>Hard safety gate</small></li><li>Fewest Severe miles</li><li>Fewest High miles</li><li>Lowest distance-weighted average risk</li><li>Shortest total travel time</li></ol></section>
      </div>

      <section className="risk-panel risk-status"><h3>Live Corridor Evaluation</h3><div className="risk-status-row"><span>Route</span><strong>{route?.name || 'Run a trip analysis to populate checkpoints'}</strong><span>Checkpoints</span><strong>{route?.checkpoints?.length || 0}</strong><span>Max risk</span><strong className="risk-badge">{route?.summary?.max_risk_level || '—'}</strong></div></section>
      <section className="risk-panel"><h3>Origin → Destination Route Map</h3><MapPanel {...mapProps} checkpointsEnabled={checkpointsEnabled} /></section>
    </div>
  );
}
