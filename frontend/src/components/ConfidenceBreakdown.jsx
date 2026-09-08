import React from 'react'

/**
 * ConfidenceBreakdown — Bar chart showing three confidence sub-scores.
 * retrieval: How well evidence matched the query
 * consistency: Whether evidence contains contradictions
 * coverage: Breadth of evidence found
 */
const DIMENSIONS = [
  { key: 'retrieval',    label: 'Retrieval',    desc: 'How well evidence matched the query', icon: '🎯' },
  { key: 'consistency',  label: 'Consistency',  desc: 'No contradictions detected',          icon: '⚖️' },
  { key: 'coverage',     label: 'Coverage',     desc: 'Breadth of supporting evidence',      icon: '📚' },
]

function getBarColor(v) {
  if (v >= 0.75) return '#10b981'
  if (v >= 0.5)  return '#3b82f6'
  if (v >= 0.3)  return '#f59e0b'
  return '#6b7280'
}

export default function ConfidenceBreakdown({ breakdown }) {
  if (!breakdown) return null

  return (
    <div className="conf-breakdown">
      <div className="conf-breakdown-title">Confidence Breakdown</div>
      {DIMENSIONS.map(({ key, label, desc, icon }) => {
        const val = breakdown[key] ?? 0
        const pct = Math.round(val * 100)
        const color = getBarColor(val)
        return (
          <div key={key} className="conf-dim">
            <div className="conf-dim-header">
              <span className="conf-dim-icon">{icon}</span>
              <span className="conf-dim-label">{label}</span>
              <span className="conf-dim-desc">{desc}</span>
              <span className="conf-dim-value" style={{ color }}>{pct}%</span>
            </div>
            <div className="conf-dim-track">
              <div
                className="conf-dim-fill"
                style={{
                  width: `${pct}%`,
                  background: color,
                  boxShadow: `0 0 8px ${color}60`,
                }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
