import React, { useEffect, useRef } from 'react'

/**
 * ConfidenceRing — Animated SVG ring that fills based on the overall confidence score.
 * Animates on mount for a premium feel.
 */
export default function ConfidenceRing({ value, size = 96, strokeWidth = 8 }) {
  const circleRef = useRef(null)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const pct = Math.max(0, Math.min(1, value))

  const color =
    pct >= 0.75 ? '#10b981' :
    pct >= 0.5  ? '#3b82f6' :
    pct >= 0.3  ? '#f59e0b' :
                  '#6b7280'

  useEffect(() => {
    if (!circleRef.current) return
    // Start at 0 offset (empty ring), animate to final
    circleRef.current.style.transition = 'none'
    circleRef.current.style.strokeDashoffset = circumference
    // Force reflow
    void circleRef.current.getBoundingClientRect()
    circleRef.current.style.transition = 'stroke-dashoffset 0.9s cubic-bezier(0.4, 0, 0.2, 1)'
    circleRef.current.style.strokeDashoffset = circumference * (1 - pct)
  }, [value, circumference, pct])

  return (
    <div className="confidence-ring-wrapper" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        {/* Fill */}
        <circle
          ref={circleRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
          style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
        />
      </svg>
      <div className="confidence-ring-label">
        <div className="confidence-ring-value" style={{ color }}>
          {Math.round(pct * 100)}%
        </div>
        <div className="confidence-ring-text">confidence</div>
      </div>
    </div>
  )
}
