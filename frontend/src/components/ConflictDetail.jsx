import React, { useState } from 'react'

export default function ConflictDetail({ conflict, index }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="conflict-card" id={`conflict-${index}`}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
          marginBottom: expanded ? 16 : 0,
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="section-label" style={{ marginBottom: 0 }}>
          <span>⚡</span>
          CONFLICT {index + 1}: {conflict.section_a} ↔ {conflict.section_b}
        </div>
        <span style={{ color: '#94a3b8', fontSize: 12 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <>
          {/* Two passages side by side */}
          <div className="conflict-passages">
            <div className="conflict-passage">
              <div className="conflict-passage-label">
                <span>🔵</span> Provision A
              </div>
              <div className="conflict-passage-ref">{conflict.section_a}</div>
              <div className="conflict-passage-text">
                "{conflict.text_a?.slice(0, 250)}{conflict.text_a?.length > 250 ? '…' : ''}"
              </div>
            </div>
            <div className="conflict-passage">
              <div className="conflict-passage-label">
                <span>🟡</span> Provision B
              </div>
              <div className="conflict-passage-ref">{conflict.section_b}</div>
              <div className="conflict-passage-text">
                "{conflict.text_b?.slice(0, 250)}{conflict.text_b?.length > 250 ? '…' : ''}"
              </div>
            </div>
          </div>

          {/* Explanation */}
          <div className="conflict-explanation">
            <strong>Conflict Explanation:</strong><br />
            {conflict.explanation}
          </div>

          {/* Precedence */}
          <div className={`precedence-note ${conflict.precedence_found ? 'precedence-found' : 'precedence-not-found'}`}>
            {conflict.precedence_found ? (
              <>✅ A precedence rule was found: {conflict.precedence_rule}</>
            ) : (
              <>❌ No precedence rule found. The rulebook does not establish which provision takes priority.</>
            )}
          </div>
        </>
      )}
    </div>
  )
}
