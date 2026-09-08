import { useState, useEffect, useCallback } from 'react'

const STORAGE_KEY = 'rulebook_ai_session_history'

/**
 * useSessionHistory — Manages a persistent session history in localStorage.
 *
 * Each history item is a full AskResponse plus a unique id and timestamp.
 * Returns:
 *   history   — array of history items (newest first)
 *   addEntry  — (response) => void  — adds a new response to history
 *   clearHistory — () => void
 *   sessionStats — { total, conflictCount, avgConfidence }
 */
export default function useSessionHistory() {
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // Persist to localStorage whenever history changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
    } catch {
      // Quota exceeded — ignore
    }
  }, [history])

  const addEntry = useCallback((response) => {
    const entry = {
      ...response,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    }
    setHistory(prev => [entry, ...prev].slice(0, 50)) // keep max 50 entries
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    try { localStorage.removeItem(STORAGE_KEY) } catch {}
  }, [])

  const sessionStats = {
    total: history.length,
    conflictCount: history.filter(h => h.response_type === 'CONFLICTING').length,
    avgConfidence: history.length > 0
      ? Math.round(history.reduce((s, h) => s + (h.confidence ?? 0), 0) / history.length * 100)
      : 0,
  }

  return { history, addEntry, clearHistory, sessionStats }
}
