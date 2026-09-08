import React from 'react'

/**
 * ConflictMap — SVG conflict visualization.
 * Shows the user question connecting to conflicting sections with a clear CONFLICT node.
 */
export default function ConflictMap({ question, conflicts }) {
  if (!conflicts || conflicts.length === 0) return null

  const conflict = conflicts[0]
  const secA = conflict.section_a || 'Provision A'
  const secB = conflict.section_b || 'Provision B'
  const shortQ = question.length > 50 ? question.slice(0, 50) + '…' : question

  return (
    <svg
      className="conflict-map-svg"
      viewBox="0 0 500 260"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Conflict map showing two policy sections in disagreement"
    >
      <defs>
        <linearGradient id="gradBlue" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="gradRed" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background */}
      <rect width="500" height="260" rx="12" fill="rgba(15,22,41,0.7)" />

      {/* Question Node */}
      <rect x="150" y="12" width="200" height="48" rx="8"
        fill="url(#gradBlue)" filter="url(#glow)" opacity="0.9" />
      <text x="250" y="30" textAnchor="middle" fill="white" fontSize="10" fontWeight="600"
        fontFamily="Inter, sans-serif">USER QUESTION</text>
      <text x="250" y="48" textAnchor="middle" fill="rgba(255,255,255,0.8)" fontSize="9"
        fontFamily="Inter, sans-serif">{shortQ}</text>

      {/* Lines from question to sections */}
      <line x1="180" y1="60" x2="110" y2="140"
        stroke="#6366f1" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.7" />
      <line x1="320" y1="60" x2="390" y2="140"
        stroke="#6366f1" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.7" />

      {/* Section A */}
      <rect x="30" y="140" width="160" height="60" rx="8"
        fill="rgba(99,102,241,0.15)" stroke="rgba(99,102,241,0.5)" strokeWidth="1.5" />
      <text x="110" y="162" textAnchor="middle" fill="#a5b4fc" fontSize="10" fontWeight="700"
        fontFamily="Inter, sans-serif">{secA}</text>
      <text x="110" y="178" textAnchor="middle" fill="rgba(165,180,252,0.7)" fontSize="9"
        fontFamily="Inter, sans-serif">Rule A</text>
      <text x="110" y="192" textAnchor="middle" fill="rgba(165,180,252,0.6)" fontSize="8"
        fontFamily="Inter, sans-serif">{conflict.document_a || 'Document A'}</text>

      {/* Section B */}
      <rect x="310" y="140" width="160" height="60" rx="8"
        fill="rgba(245,158,11,0.12)" stroke="rgba(245,158,11,0.4)" strokeWidth="1.5" />
      <text x="390" y="162" textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="700"
        fontFamily="Inter, sans-serif">{secB}</text>
      <text x="390" y="178" textAnchor="middle" fill="rgba(252,211,77,0.7)" fontSize="9"
        fontFamily="Inter, sans-serif">Rule B</text>
      <text x="390" y="192" textAnchor="middle" fill="rgba(252,211,77,0.6)" fontSize="8"
        fontFamily="Inter, sans-serif">{conflict.document_b || 'Document B'}</text>

      {/* Lines from sections to conflict */}
      <line x1="190" y1="200" x2="225" y2="230"
        stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.8" />
      <line x1="310" y1="200" x2="275" y2="230"
        stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.8" />

      {/* CONFLICT Node */}
      <rect x="165" y="220" width="170" height="32" rx="16"
        fill="url(#gradRed)" opacity="0.9" filter="url(#glow)" />
      <text x="250" y="240" textAnchor="middle" fill="white" fontSize="12" fontWeight="800"
        fontFamily="Inter, sans-serif" letterSpacing="1">⚡ CONFLICT</text>
    </svg>
  )
}
