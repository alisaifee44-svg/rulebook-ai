import React from 'react'

const TYPE_CONFIG = {
  SUPPORTED: {
    icon: '✅',
    label: 'Supported',
    className: 'type-supported',
  },
  CONFLICTING: {
    icon: '⚠️',
    label: 'Conflicting Policies',
    className: 'type-conflicting',
  },
  INSUFFICIENT: {
    icon: '❔',
    label: 'Insufficient Evidence',
    className: 'type-insufficient',
  },
}

export default function ResponseBadge({ type }) {
  const config = TYPE_CONFIG[type] || TYPE_CONFIG['INSUFFICIENT']
  return (
    <span
      className={`response-type-badge ${config.className}`}
      id="response-type-badge"
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  )
}
