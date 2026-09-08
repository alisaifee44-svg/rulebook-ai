import React from 'react'

/**
 * RelatedQuestions — Clickable chip grid of follow-up suggestions.
 * Calls onSelect(question) when a chip is clicked.
 */
export default function RelatedQuestions({ suggestions, onSelect }) {
  if (!suggestions || suggestions.length === 0) return null

  return (
    <div className="related-questions" id="related-questions">
      <div className="related-questions-label">
        <span>💡</span>
        <span>Follow-up questions you might ask</span>
      </div>
      <div className="related-questions-grid">
        {suggestions.map((q, i) => (
          <button
            key={i}
            id={`suggestion-${i}`}
            className="suggestion-chip"
            onClick={() => onSelect(q)}
            title={q}
          >
            <span className="suggestion-chip-icon">→</span>
            <span className="suggestion-chip-text">{q}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
