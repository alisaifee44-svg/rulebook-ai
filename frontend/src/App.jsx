import React, { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import EvidenceCard from './components/EvidenceCard'
import ConflictMap from './components/ConflictMap'
import ResponseBadge from './components/ResponseBadge'
import ConflictDetail from './components/ConflictDetail'

const API_BASE = '/api'

const DEMO_QUESTIONS = [
  {
    label: '📋 Normal answer — attendance requirement',
    question: 'What attendance percentage is required for examination eligibility?',
    type: 'supported',
  },
  {
    label: '⚠️ Contradiction — medical exemption attendance',
    question: 'I have 68% attendance and an approved medical condition. Can I appear for the examination?',
    type: 'conflicting',
  },
  {
    label: '⚠️ Contradiction — supplementary exam fee',
    question: 'What is the fee for registering for a supplementary examination?',
    type: 'conflicting',
  },
  {
    label: '❓ Unknown — cousin wedding',
    question: "Can I miss my exam because of my cousin's wedding?",
    type: 'insufficient',
  },
  {
    label: '📚 Library borrowing limit',
    question: 'How many books can an undergraduate student borrow from the library?',
    type: 'supported',
  },
  {
    label: '🏠 Hostel curfew time',
    question: 'What is the curfew time for hostel students on weekdays?',
    type: 'supported',
  },
  {
    label: '❓ Unknown — laptop repair extension',
    question: 'Can I get an assignment extension because my laptop broke?',
    type: 'insufficient',
  },
]

export default function App() {
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState(null)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState(null)
  const textareaRef = useRef(null)
  const resultRef = useRef(null)

  // Fetch stats on mount
  useEffect(() => {
    axios.get(`${API_BASE}/stats`)
      .then(r => setStats(r.data))
      .catch(() => {})
  }, [])

  const handleAsk = async (q = question) => {
    const trimmed = q.trim()
    if (!trimmed || loading) return
    setQuestion(trimmed)
    setLoading(true)
    setResponse(null)
    setError(null)

    try {
      const res = await axios.post(`${API_BASE}/ask`, { question: trimmed })
      setResponse(res.data)
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Failed to connect to backend.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleAsk()
    }
  }

  const handleDemo = (demo) => {
    setQuestion(demo.question)
    handleAsk(demo.question)
    textareaRef.current?.focus()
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

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-inner">
          <div className="header-brand">
            <div className="header-icon">📚</div>
            <div>
              <div className="header-title">University Rulebook Intelligence</div>
              <div className="header-subtitle">Evidence-based policy assistant</div>
            </div>
          </div>
          <div className="header-badges">
            <span className="badge badge-demo">DEMO DATA</span>
            {stats && (
              <span className="badge">{stats.chunk_count} chunks · {stats.document_count} docs</span>
            )}
            <span className="badge">RAG + Contradiction Detection</span>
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
            <div className="how-step-desc">Semantic search finds the most relevant rulebook passages using cosine similarity</div>
          </div>
          <div className="how-step">
            <div className="how-step-icon">⚡</div>
            <div className="how-step-title">Detect Conflicts</div>
            <div className="how-step-desc">Deterministic analysis checks if retrieved passages contain contradictory rules</div>
          </div>
          <div className="how-step">
            <div className="how-step-icon">📊</div>
            <div className="how-step-title">Show Evidence</div>
            <div className="how-step-desc">Answer is generated with citations, similarity scores, and explicit uncertainty flags</div>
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
            <div className="loading-steps">Embedding query → Cosine similarity → Contradiction analysis → LLM reasoning</div>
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
            {/* Header */}
            <div className="response-header">
              <ResponseBadge type={response.response_type} />
              <span className="confidence-pill">
                Confidence: {(response.confidence * 100).toFixed(0)}%
              </span>
              <span className="provider-pill">
                {response.llm_provider}
              </span>
            </div>

            {/* Warning Banner */}
            {response.warning && (
              <div className="warning-banner">
                <span>⚠️</span>
                {response.warning}
              </div>
            )}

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
                    <EvidenceCard key={ev.chunk_id} evidence={ev} rank={i + 1} />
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
