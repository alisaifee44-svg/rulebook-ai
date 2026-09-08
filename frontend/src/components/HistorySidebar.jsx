import React from 'react'

/**
 * HistorySidebar — Collapsible left sidebar showing the session's question history.
 * Each entry shows the question, response type badge, and confidence.
 * Clicking an entry calls onSelect(historyItem) to re-expand that answer.
 */
export default function HistorySidebar({ history, isOpen, onToggle, onSelect, currentIndex }) {
  const typeColor = {
    SUPPORTED:    { bg: 'rgba(16,185,129,0.15)',  text: '#10b981', label: '✅' },
    CONFLICTING:  { bg: 'rgba(245,158,11,0.15)',  text: '#f59e0b', label: '⚠️' },
    INSUFFICIENT: { bg: 'rgba(107,114,128,0.15)', text: '#6b7280', label: '❔' },
  }

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div className="sidebar-overlay" onClick={onToggle} aria-hidden="true" />
      )}

      <aside className={`history-sidebar ${isOpen ? 'open' : ''}`} id="history-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <span>🕐</span>
            <span>Session History</span>
          </div>
          <button className="sidebar-close" onClick={onToggle} id="sidebar-close-btn" aria-label="Close sidebar">
            ✕
          </button>
        </div>

        {history.length === 0 ? (
          <div className="sidebar-empty">
            <div style={{ fontSize: 28, marginBottom: 8 }}>📋</div>
            <div>Questions you ask will appear here</div>
          </div>
        ) : (
          <div className="sidebar-list">
            {history.map((item, i) => {
              const meta = typeColor[item.response_type] || typeColor.INSUFFICIENT
              const isCurrent = i === currentIndex
              return (
                <button
                  key={item.id}
                  id={`history-item-${i}`}
                  className={`sidebar-item ${isCurrent ? 'active' : ''}`}
                  onClick={() => onSelect(item, i)}
                >
                  <div className="sidebar-item-header">
                    <span className="sidebar-item-num">#{i + 1}</span>
                    <span
                      className="sidebar-item-badge"
                      style={{ background: meta.bg, color: meta.text }}
                    >
                      {meta.label} {item.response_type}
                    </span>
                    <span className="sidebar-item-conf">
                      {Math.round((item.confidence ?? 0) * 100)}%
                    </span>
                  </div>
                  <div className="sidebar-item-question">{item.question}</div>
                </button>
              )
            })}
          </div>
        )}
      </aside>
    </>
  )
}
