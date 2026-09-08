import React from 'react'

/**
 * QueryExpansionBadge — Shows the terms that were added to the query before retrieval.
 * Extracted from App.jsx to be reusable and self-contained.
 */
export default function QueryExpansionBadge({ expandedTerms }) {
  if (!expandedTerms || expandedTerms.length === 0) return null

  return (
    <div className="expansion-row" id="expansion-indicator">
      <span className="expansion-label">🔎 Also searched for:</span>
      <div className="expansion-tags">
        {expandedTerms.map((term, i) => (
          <span key={i} className="expansion-tag">{term}</span>
        ))}
      </div>
    </div>
  )
}
