import React, { useState, useRef, useEffect, useCallback } from 'react'
import axios from 'axios'
import EvidenceCard from './components/EvidenceCard'
import ConflictMap from './components/ConflictMap'
import ResponseBadge from './components/ResponseBadge'
import ConflictDetail from './components/ConflictDetail'
import ConfidenceRing from './components/ConfidenceRing'
import ConfidenceBreakdown from './components/ConfidenceBreakdown'
import RelatedQuestions from './components/RelatedQuestions'
import HistorySidebar from './components/HistorySidebar'
import QueryExpansionBadge from './components/QueryExpansionBadge'
import useSessionHistory from './hooks/useSessionHistory'

const API_BASE = '/api'

const DEMO_QUESTIONS = [
  { label: '📋 Attendance requirement',      question: 'What attendance percentage is required for examination eligibility?',                         type: 'supported'    },
  { label: '⚠️ Medical exemption conflict',  question: 'I have 68% attendance and an approved medical condition. Can I appear for the examination?',  type: 'conflicting'  },
  { label: '⚠️ Supplementary exam fee',      question: 'What is the fee for registering for a supplementary examination?',                            type: 'conflicting'  },
  { label: '❓ Cousin wedding excuse',        question: "Can I miss my exam because of my cousin's wedding?",                                           type: 'insufficient' },
  { label: '📚 Library borrowing limit',     question: 'How many books can an undergraduate student borrow from the library?',                         type: 'supported'    },
  { label: '🏠 Hostel curfew time',          question: 'What is the curfew time for hostel students on weekdays?',                                     type: 'supported'    },
  { label: '❓ Laptop repair extension',     question: 'Can I get an assignment extension because my laptop broke?',                                    type: 'insufficient' },
]

export default function App() {
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState(null)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(-1)
  const [toast, setToast] = useState(null)

  const textareaRef = useRef(null)
  const resultRef = useRef(null)

  const { history, addEntry, clearHistory, sessionStats } = useSessionHistory()

  // Fetch stats on mount
  useEffect(() => {
    axios.get(`${API_BASE}/stats`)
      .then(r => setStats(r.data))
      .catch(() => {})
  }, [])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  // Build conversation context from history (last 2 turns)
  const buildContext = () =>
    history.slice(0, 2).map(h => ({
      question: h.question,
      answer: h.answer,
      response_type: h.response_type,
    })).reverse()

  const handleAsk = useCallback(async (q = question) => {
    const trimmed = q.trim()
    if (!trimmed || loading) return
    setQuestion(trimmed)
    setLoading(true)
    setResponse(null)
    setError(null)
    setCurrentHistoryIndex(-1)

    try {
      const res = await axios.post(`${API_BASE}/ask`, {
        question: trimmed,
        context: buildContext(),
      })
      setResponse(res.data)
      addEntry(res.data)
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Failed to connect to backend.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [question, loading, history])  // eslint-disable-line

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleAsk()
    }
  }

  const handleDemo = (demo) => {
    setQuestion(demo.question)
    handleAsk(demo.question)
  }

  const handleSuggestion = (q) => {
    setQuestion(q)
    handleAsk(q)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleHistorySelect = (item, index) => {
    setResponse(item)
    setQuestion(item.question)
    setCurrentHistoryIndex(index)
    setSidebarOpen(false)
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }

  const handleExport = () => {
    if (!response) return
    const lines = [
      `# Rulebook AI — Query Export`,
      `**Question:** ${response.question}`,
      `**Response Type:** ${response.response_type}`,
      `**Confidence:** ${Math.round(response.confidence * 100)}%`,
      ``,
      `## Answer`,
      response.answer,
      ``,
      `## Explanation`,
      response.explanation,
      ``,
      `## Evidence (${response.evidence?.length ?? 0} passages)`,
      ...(response.evidence ?? []).map((ev, i) =>
        `### ${i + 1}. §${ev.section} — ${ev.section_title}\n> ${ev.text}\n\nSimilarity: ${Math.round(ev.similarity * 100)}%`
      ),
    ]
    if (response.conflicts?.length) {
      lines.push(`\n## Conflicts Detected`)
      response.conflicts.forEach((c, i) => {
        lines.push(`### Conflict ${i + 1}\n${c.explanation}`)
      })
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rulebook-ai-${Date.now()}.md`
    a.click()
    URL.revokeObjectURL(url)
    showToast('📥 Exported as Markdown')
  }

  const getTypeClass = (type) => {
    switch (type) {
      case 'SUPPORTED': return 'supported'
      case 'CONFLICTING': return 'conflicting'
      case 'INSUFFICIENT': return 'insufficient'
      default: return ''
    }
  }

  const getConclusionIcon = (type) => {
    switch (type) {
      case 'SUPPORTED': return '✅'
      case 'CONFLICTING': return '⚠️'
      case 'INSUFFICIENT': return '❔'
      default: return '📄'
    }
  }

  // Highlight words: original question words + expanded terms
  const highlightWords = [
    ...(response?.expanded_terms ?? []),
    ...(question.split(/\s+/).filter(w => w.length > 3)),
  ]

  return (
    <div className={`app ${sidebarOpen ? 'sidebar-active' : ''}`}>
      {/* ── History Sidebar ── */}
      <HistorySidebar
        history={history}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(o => !o)}
        onSelect={handleHistorySelect}
        currentIndex={currentHistoryIndex}
      />

      {/* ── Toast ── */}
      {toast && (
        <div className="toast" id="toast-notification">{toast}</div>
      )}

      {/* ── Header ── */}
      <header className="header">
        <div className="header-inner">
          <div className="header-left">
            <button
              id="sidebar-toggle-btn"
              className="sidebar-toggle"
              onClick={() => setSidebarOpen(o => !o)}
              aria-label="Toggle history sidebar"
            >
              <span className="sidebar-toggle-icon">☰</span>
              {history.length > 0 && (
                <span className="sidebar-toggle-badge">{history.length}</span>
              )}
            </button>
            <div className="header-brand">
              <div className="header-icon">📚</div>
              <div>
                <div className="header-title">University Rulebook Intelligence</div>
                <div className="header-subtitle">Evidence-based policy assistant</div>
              </div>
            </div>
          </div>

          <div className="header-right">
            {/* Session Stats mini-dashboard */}
            {sessionStats.total > 0 && (
              <div className="session-stats">
                <div className="stat-pill">
                  <span className="stat-pill-value">{sessionStats.total}</span>
                  <span className="stat-pill-label">asked</span>
                </div>
                <div className="stat-pill">
                  <span className="stat-pill-value" style={{ color: '#f59e0b' }}>{sessionStats.conflictCount}</span>
                  <span className="stat-pill-label">conflicts</span>
                </div>
                <div className="stat-pill">
                  <span className="stat-pill-value">{sessionStats.avgConfidence}%</span>
                  <span className="stat-pill-label">avg conf.</span>
                </div>
              </div>
            )}
            <div className="header-badges">
              <span className="badge badge-demo">DEMO DATA</span>
              {stats && (
                <span className="badge">{stats.chunk_count} chunks · {stats.document_count} docs</span>
              )}
              <span className="badge">RAG + Contradiction Detection</span>
            </div>
          </div>
        </div>
      </header>

      <main className="main">
        {/* ── Hero ── */}
        <div className="hero">
          <div className="hero-eyebrow">
            <span>🔍</span> Evidence-Based · Not A Normal Chatbot
          </div>
          <h1 className="hero-title">
            Ask the <span>Rulebook</span>,<br />Get the Evidence
          </h1>
          <p className="hero-description">
            Every answer shows the actual policy passages it was built from, including section references and similarity scores.
            Contradictions are detected and reported — never hidden.
          </p>
          <p className="hero-note">
            This system uses semantic retrieval + contradiction analysis. The LLM reasons over retrieved evidence — it cannot invent policy.
          </p>
        </div>

        {/* ── How It Works ── */}
        <div className="how-it-works">
          <div className="how-step">
            <div className="how-step-icon">🔍</div>
            <div className="how-step-title">Retrieve Evidence</div>
            <div className="how-step-desc">Semantic search + query expansion finds the most relevant rulebook passages</div>
          </div>
          <div className="how-step">
            <div className="how-step-icon">⚡</div>
            <div className="how-step-title">Detect Conflicts</div>
            <div className="how-step-desc">Deterministic analysis checks if retrieved passages contain contradictory rules</div>
          </div>
          <div className="how-step">
            <div className="how-step-icon">📊</div>
            <div className="how-step-title">Show Evidence</div>
            <div className="how-step-desc">Answer with citations, similarity scores, confidence breakdown and uncertainty flags</div>
          </div>
        </div>

        {/* ── Search ── */}
        <div className="search-section">
          <div className="search-box">
            <div className="search-input-row">
              <textarea
                ref={textareaRef}
                id="question-input"
                className="search-textarea"
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about university policy... (Ctrl+Enter to submit)"
                rows={2}
              />
              <button
                id="ask-button"
                className="search-btn"
                onClick={() => handleAsk()}
                disabled={!question.trim() || loading}
              >
                {loading ? (
                  <>
                    <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                    Thinking…
                  </>
                ) : (
                  <><span>ASK</span> →</>
                )}
              </button>
            </div>
          </div>

          {/* Query Expansion Badge */}
          <QueryExpansionBadge expandedTerms={response?.expanded_terms} />

          {/* Demo Questions */}
          <div className="demo-section">
            <div className="demo-label">Try these demo questions:</div>
            <div className="demo-pills">
              {DEMO_QUESTIONS.map((demo, i) => (
                <button
                  key={i}
                  className={`demo-pill ${demo.type}`}
                  onClick={() => handleDemo(demo)}
                  id={`demo-btn-${i}`}
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div className="loading-state">
            <div className="spinner" />
            <div className="loading-text">Retrieving evidence from rulebook…</div>
            <div className="loading-steps">Query expansion → Embedding → Cosine similarity → Contradiction analysis → LLM reasoning</div>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div className="error-state">
            <span style={{ fontSize: 24 }}>⚠️</span>
            <div>
              <strong>Error:</strong> {error}
              <br />
              <small style={{ color: '#94a3b8' }}>Make sure the backend is running at localhost:8000</small>
            </div>
          </div>
        )}

        {/* ── Response ── */}
        {response && !loading && (
          <div className="response-container" ref={resultRef} id="response-panel">

            {/* Response Header row */}
            <div className="response-header">
              <ResponseBadge type={response.response_type} />
              <span className="provider-pill">{response.llm_provider}</span>
              {response.question_number > 1 && (
                <span className="qnum-pill">Q#{response.question_number}</span>
              )}
              <div style={{ flex: 1 }} />
              <button
                id="export-btn"
                className="export-btn"
                onClick={handleExport}
                title="Export as Markdown"
              >
                📥 Export
              </button>
            </div>

            {/* Warning Banner */}
            {response.warning && (
              <div className="warning-banner">
                <span>⚠️</span>
                {response.warning}
              </div>
            )}

            {/* Confidence row: Ring + Breakdown */}
            <div className="confidence-row">
              <ConfidenceRing value={response.confidence} />
              <ConfidenceBreakdown breakdown={response.confidence_breakdown} />
            </div>

            {/* Answer Card */}
            <div className={`answer-card ${getTypeClass(response.response_type)}`}>
              <div className="section-label">📝 RESPONSE</div>
              <div className="answer-text">{response.answer}</div>
              {response.explanation && (
                <>
                  <div className="divider" style={{ margin: '12px 0' }} />
                  <div className="explanation-text">{response.explanation}</div>
                </>
              )}
            </div>

            {/* Conflict Map (only for CONFLICTING) */}
            {response.response_type === 'CONFLICTING' && response.conflicts.length > 0 && (
              <div className="conflict-section">
                <div className="section-label">⚠️ CONFLICT MAP</div>
                <ConflictMap
                  question={response.question}
                  conflicts={response.conflicts}
                />
                {response.conflicts.map((conflict, i) => (
                  <ConflictDetail key={i} conflict={conflict} index={i} />
                ))}
              </div>
            )}

            {/* Evidence Section */}
            {response.evidence && response.evidence.length > 0 && (
              <div className="evidence-section">
                <div className="section-label">🔎 EVIDENCE ({response.evidence.length} passages retrieved)</div>
                <div className="evidence-grid">
                  {response.evidence.map((ev, i) => (
                    <EvidenceCard
                      key={ev.chunk_id}
                      evidence={ev}
                      rank={i + 1}
                      highlightWords={highlightWords}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Conclusion */}
            <div className="conclusion-box">
              <div className={`conclusion-icon conclusion-${getTypeClass(response.response_type)}`}>
                {getConclusionIcon(response.response_type)}
              </div>
              <div className="conclusion-content">
                <div className="conclusion-title">Conclusion</div>
                <div className="conclusion-text">
                  {response.response_type === 'SUPPORTED' && (
                    `The rulebook contains consistent evidence to answer this question. `
                    + `The answer is based on ${response.evidence.length} retrieved passage(s) with a top similarity of ${(response.evidence[0]?.similarity * 100).toFixed(0)}%.`
                  )}
                  {response.response_type === 'CONFLICTING' && (
                    `The rulebook contains ${response.conflicts.length} conflicting provision(s) relevant to this question. `
                    + `The system does not arbitrarily choose one rule — both provisions are shown. `
                    + (response.conflicts[0]?.precedence_found ? `A precedence rule was found.` : `No precedence rule was found.`)
                  )}
                  {response.response_type === 'INSUFFICIENT' && (
                    `The rulebook does not contain sufficient evidence to answer this question. `
                    + `The system will not hallucinate policy. Please consult the Dean of Students or the relevant administrative office.`
                  )}
                </div>
              </div>
            </div>

            {/* Related / Follow-up Questions */}
            <RelatedQuestions
              suggestions={response.suggestions}
              onSelect={handleSuggestion}
            />
          </div>
        )}

        {/* ── Empty State ── */}
        {!response && !loading && !error && (
          <div className="empty-state">
            <div className="empty-state-icon">📖</div>
            <div className="empty-state-title">Ready to answer your policy questions</div>
            <div className="empty-state-text">
              Ask about attendance, examinations, scholarships, hostel rules, fees, and more.<br />
              The system will show you exactly which sections of the rulebook it used — and warn you when rules conflict.
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
