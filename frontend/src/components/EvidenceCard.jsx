import React, { useMemo } from 'react'

function getSimilarityColor(score) {
  if (score >= 0.8) return '#10b981'
  if (score >= 0.6) return '#3b82f6'
  if (score >= 0.4) return '#f59e0b'
  return '#6b7280'
}

/**
 * Highlights occurrences of any of the given terms in `text`.
 * Returns an array of React nodes (strings and <mark> elements).
 */
function highlightTerms(text, terms) {
  if (!terms || terms.length === 0) return [text]

  // Build a regex that matches any of the terms (case-insensitive)
  const escaped = terms
    .filter(t => t && t.length > 2)
    .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (escaped.length === 0) return [text]

  const pattern = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = text.split(pattern)

  return parts.map((part, i) =>
    pattern.test(part)
      ? <mark key={i} className="evidence-highlight">{part}</mark>
      : part
  )
}

export default function EvidenceCard({ evidence, rank, highlightWords = [] }) {
  const simPercent = Math.round(evidence.similarity * 100)
  const simColor = getSimilarityColor(evidence.similarity)

  const highlighted = useMemo(
    () => highlightTerms(evidence.text, highlightWords),
    [evidence.text, highlightWords]
  )

  return (
    <div className="evidence-card" id={`evidence-${rank}`}>
      <div className="evidence-card-header">
        <div className="evidence-section-ref">
          <div>
            {evidence.section && (
              <span className="section-tag">§{evidence.section}</span>
            )}
            {!evidence.section && (
              <span className="section-tag">#{rank}</span>
            )}
            <div style={{ marginTop: 6 }}>
              <div className="section-title-text">{evidence.section_title}</div>
              <div className="doc-name">{evidence.document_title}</div>
              {evidence.page_number && (
                <div className="doc-name">Page {evidence.page_number}</div>
              )}
            </div>
          </div>
        </div>
        <div className="similarity-badge">
          <div className="similarity-value" style={{ color: simColor }}>
            {simPercent}%
          </div>
          <div className="similarity-label">similarity</div>
          <div className="similarity-bar">
            <div
              className="similarity-fill"
              style={{ width: `${simPercent}%`, background: simColor }}
            />
          </div>
        </div>
      </div>
      <div className="evidence-text">
        "{highlighted}"
      </div>
      {evidence.source_url && (
        <div style={{ marginTop: 8, fontSize: 11, color: '#64748b' }}>
          Source: <a href={evidence.source_url} target="_blank" rel="noopener noreferrer"
            style={{ color: '#6366f1' }}>{evidence.source_url}</a>
        </div>
      )}
    </div>
  )
}
