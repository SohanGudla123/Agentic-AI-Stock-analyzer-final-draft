import React from 'react';

/**
 * MetricBar — horizontal progress bar with min/max/value
 * @param {number} value - current value
 * @param {number} min - minimum
 * @param {number} max - maximum
 * @param {string} color - fill color (CSS value)
 * @param {string} label - label text
 * @param {string} valueFmt - formatted value string
 */
function MetricBar({ value, min, max, color = 'var(--accent-neon-blue)', label, valueFmt, minLabel, maxLabel }) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {label && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <span>{label}</span>
          {valueFmt && <span className="financial-number" style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{valueFmt}</span>}
        </div>
      )}
      <div className="metric-bar-track">
        <div className="metric-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      {(minLabel || maxLabel) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  );
}

export default MetricBar;
