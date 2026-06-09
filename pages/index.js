import { useState, useEffect, useRef, useCallback } from 'react'
import { FLOW_A, FLOW_B, FLOW_A_LABEL, FLOW_B_LABEL } from '../lib/ivrFlow'

const audioCache = new Map()

async function fetchAudio(text) {
  if (audioCache.has(text)) return audioCache.get(text)
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) throw new Error('Audio fetch failed')
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  audioCache.set(text, url)
  return url
}

const DIALPAD_KEYS = ['1','2','3','4','5','6','7','8','9','*','0','#']

function getActiveKeys(node) {
  if (!node || !node.options) return new Set()
  return new Set(Object.keys(node.options))
}

// ── Tree modal ─────────────────────────────────────────────────────────────

function buildTree(flow, nodeId, visited = new Set()) {
  if (visited.has(nodeId)) return null
  visited.add(nodeId)
  const node = flow[nodeId]
  if (!node) return null
  return {
    id: nodeId,
    prompt: node.prompt,
    terminal: !!node.terminal,
    children: node.options
      ? Object.entries(node.options).map(([key, targetId]) => ({
          key,
          node: buildTree(flow, targetId, new Set(visited)),
        }))
      : [],
  }
}

function TreeNode({ item, depth = 0 }) {
  const [open, setOpen] = useState(depth < 2)
  if (!item) return null
  const hasChildren = item.children && item.children.length > 0
  const indent = depth * 16

  return (
    <div style={{ marginLeft: indent }}>
      <div
        onClick={() => hasChildren && setOpen(o => !o)}
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          padding: '6px 8px',
          borderRadius: 6,
          cursor: hasChildren ? 'pointer' : 'default',
          background: depth === 0 ? 'var(--teal-100)' : 'transparent',
          marginBottom: 2,
        }}
      >
        {hasChildren && (
          <span style={{
            fontSize: '0.625rem',
            color: 'var(--teal-700)',
            marginTop: 3,
            flexShrink: 0,
            userSelect: 'none',
          }}>
            {open ? '▼' : '▶'}
          </span>
        )}
        {item.terminal && (
          <span style={{
            fontSize: '0.625rem',
            color: 'var(--color-secondary)',
            marginTop: 3,
            flexShrink: 0,
          }}>●</span>
        )}
        <span style={{
          fontSize: '0.8125rem',
          color: item.terminal ? 'var(--neutral-500)' : 'var(--neutral-800)',
          lineHeight: 1.5,
          fontStyle: item.terminal ? 'italic' : 'normal',
        }}>
          {item.prompt}
        </span>
      </div>
      {open && hasChildren && (
        <div style={{
          borderLeft: '2px solid var(--teal-200)',
          marginLeft: 8,
          paddingLeft: 4,
          marginBottom: 4,
        }}>
          {item.children.map(({ key, node }) => node && (
            <div key={key}>
              <div style={{
                fontSize: '0.6875rem',
                color: 'var(--teal-700)',
                fontWeight: 700,
                padding: '2px 8px',
              }}>
                Press {key}
              </div>
              <TreeNode item={node} depth={depth + 1} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TreeModal({ flow, label, onClose }) {
  const tree = buildTree(flow, 'main')
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '40px 16px',
        overflowY: 'auto',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--surface-card)',
          borderRadius: 12,
          boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
          width: '100%',
          maxWidth: 600,
          overflow: 'hidden',
        }}
      >
        <div style={{
          background: 'var(--teal-900)',
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span style={{ color: 'white', fontWeight: 600, fontSize: '0.9375rem' }}>
            {label} — dialog tree
          </span>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,0.7)',
              cursor: 'pointer',
              fontSize: '1.25rem',
              lineHeight: 1,
              padding: 0,
            }}
          >
            ×
          </button>
        </div>
        <div style={{
          padding: '16px 12px',
          maxHeight: '70vh',
          overflowY: 'auto',
        }}>
          <div style={{
            fontSize: '0.6875rem',
            color: 'var(--neutral-500)',
            marginBottom: 12,
            padding: '0 8px',
          }}>
            <span style={{ marginRight: 12 }}>▶ expandable node</span>
            <span style={{ color: 'var(--color-secondary)' }}>● terminal</span>
          </div>
          <TreeNode item={tree} depth={0} />
        </div>
      </div>
    </div>
  )
}

// ── Breadcrumb ─────────────────────────────────────────────────────────────

const CRUMB_LABELS = {
  main: 'Main menu',
  motor: 'Motor', home: 'Home',
  motor_claim: 'Lodge claim', motor_payment: 'Payment', motor_update: 'Update policy',
  home_claim: 'Lodge claim', home_payment: 'Payment', home_update: 'Update policy',
  claim: 'Lodge claim', payment: 'Payment', update: 'Update policy',
  claim_motor: 'Motor', claim_home: 'Home',
  payment_motor: 'Motor', payment_home: 'Home',
  update_motor: 'Motor', update_home: 'Home',
}

function BreadcrumbTrail({ history }) {
  if (!history.length) return null
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap',
      fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 12,
    }}>
      {history.map((id, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {i > 0 && <span style={{ color: 'var(--neutral-300)' }}>›</span>}
          <span>{CRUMB_LABELS[id] || id}</span>
        </span>
      ))}
    </div>
  )
}

// ── Audio wave ─────────────────────────────────────────────────────────────

function AudioWave({ playing }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 20 }}>
      {[1,2,3,4,5].map(i => (
        <div key={i} style={{
          width: 3, borderRadius: 2,
          background: 'var(--color-primary)',
          height: playing ? `${8 + (i % 3) * 6}px` : '4px',
          transition: playing ? `height ${0.2 + i * 0.07}s ease-in-out` : 'height 0.2s ease',
          animation: playing ? `wave-${i} ${0.8 + i * 0.1}s ease-in-out infinite alternate` : 'none',
        }} />
      ))}
      <style>{`
        @keyframes wave-1 { from{height:4px} to{height:16px} }
        @keyframes wave-2 { from{height:8px} to{height:20px} }
        @keyframes wave-3 { from{height:12px} to{height:8px} }
        @keyframes wave-4 { from{height:6px} to{height:18px} }
        @keyframes wave-5 { from{height:10px} to{height:6px} }
        @media (prefers-reduced-motion: reduce) {
          @keyframes wave-1,@keyframes wave-2,@keyframes wave-3,
          @keyframes wave-4,@keyframes wave-5 { from{} to{} }
        }
      `}</style>
    </div>
  )
}

// ── IVR simulator instance ─────────────────────────────────────────────────

function IVRSimulator({ flow }) {
  const [callStarted, setCallStarted] = useState(false)
  const [currentId, setCurrentId] = useState('main')
  const [history, setHistory] = useState([])
  const [status, setStatus] = useState('idle')
  const [errorMsg, setErrorMsg] = useState(null)
  const audioRef = useRef(null)

  const node = flow[currentId]

  const playPrompt = useCallback(async (text) => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
    setStatus('loading')
    setErrorMsg(null)
    try {
      const url = await fetchAudio(text)
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => setStatus('idle')
      audio.onerror = () => { setStatus('error'); setErrorMsg('Audio playback failed.') }
      setStatus('playing')
      await audio.play()
    } catch {
      setStatus('error')
      setErrorMsg('Could not load audio. Check that the TTS service is configured.')
    }
  }, [])

  useEffect(() => {
    if (!callStarted) return
    if (node) playPrompt(node.prompt)
    return () => { if (audioRef.current) { audioRef.current.pause(); audioRef.current = null } }
  }, [currentId, callStarted])

  // Reset when flow changes
  useEffect(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
    setCallStarted(false)
    setCurrentId('main')
    setHistory([])
    setStatus('idle')
    setErrorMsg(null)
  }, [flow])

  function startCall() { setCallStarted(true) }

  function navigate(targetId) {
    if (status === 'loading') return
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
    setHistory(prev => [...prev, currentId])
    setCurrentId(targetId)
  }

  function restart() {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
    setCallStarted(false)
    setHistory([])
    setCurrentId('main')
    setStatus('idle')
    setErrorMsg(null)
  }

  function replay() { playPrompt(node.prompt) }

  const activeKeys = getActiveKeys(node)
  const isTerminal = node ? !!node.terminal : false

  return (
    <div style={{
      background: 'var(--surface-card)',
      border: '1px solid var(--border-default)',
      borderRadius: 16,
      boxShadow: 'var(--shadow-elevated)',
      overflow: 'hidden',
    }}>
      {/* Status bar */}
      <div style={{
        background: callStarted ? 'var(--teal-900)' : 'var(--neutral-700)',
        padding: '12px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        transition: 'background 0.3s',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 10, height: 10, borderRadius: '50%',
            background: !callStarted    ? 'var(--neutral-500)'
                      : status === 'playing' ? '#6FCF97'
                      : status === 'loading' ? '#FFD770'
                      : status === 'error'   ? '#D64545'
                      : 'var(--teal-500)',
            transition: 'background 0.2s',
          }} />
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)', letterSpacing: '0.04em' }}>
            {!callStarted         ? 'Ready to call'
           : status === 'playing' ? 'Playing'
           : status === 'loading' ? 'Connecting...'
           : status === 'error'   ? 'Error'
           : 'On call'}
          </span>
        </div>
        <AudioWave playing={status === 'playing'} />
      </div>

      {/* Screen */}
      <div style={{
        padding: 20,
        borderBottom: '1px solid var(--border-default)',
        minHeight: 140,
        display: 'flex',
        alignItems: callStarted ? 'flex-start' : 'center',
        justifyContent: callStarted ? 'flex-start' : 'center',
      }}>
        {callStarted ? (
          <div style={{ width: '100%' }}>
            <BreadcrumbTrail history={history} />
            <p style={{ fontSize: '1rem', lineHeight: 1.65, color: 'var(--neutral-700)' }}>
              {node && node.prompt}
            </p>
          </div>
        ) : (
          <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
            Press call to begin the demo
          </p>
        )}
      </div>

      {/* Dialpad */}
      <div style={{ padding: 20 }}>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8, marginBottom: isTerminal && callStarted ? 16 : 0,
        }}>
          {DIALPAD_KEYS.map(key => {
            const isActive = callStarted && activeKeys.has(key) && !isTerminal
            const isSpecial = key === '*' || key === '#'
            return (
              <button
                key={key}
                onClick={() => isActive ? navigate(node.options[key]) : undefined}
                disabled={!isActive || status === 'loading'}
                aria-label={`Press ${key}`}
                style={{
                  height: 56, borderRadius: 6,
                  border: isActive ? '1px solid var(--teal-700)' : '1px solid var(--border-default)',
                  background: isActive ? 'var(--teal-100)' : 'var(--neutral-100)',
                  color: isActive ? 'var(--teal-900)' : 'var(--neutral-300)',
                  fontSize: isSpecial ? '1.25rem' : '1.375rem',
                  fontWeight: 700, fontFamily: 'var(--font-sans)',
                  cursor: isActive ? 'pointer' : 'default',
                  transition: 'background 0.12s, border-color 0.12s',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {key}
              </button>
            )
          })}
        </div>

        {isTerminal && callStarted && (
          <div style={{
            background: 'var(--teal-100)', border: '1px solid var(--teal-200)',
            borderRadius: 6, padding: '8px 16px',
            fontSize: '0.8125rem', color: 'var(--teal-900)',
            textAlign: 'center', marginBottom: 16,
          }}>
            End of flow
          </div>
        )}

        {/* Call / end call */}
        <div style={{ marginTop: 16 }}>
          {!callStarted ? (
            <button onClick={startCall} style={btnStyle('call')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
              </svg>
              Start call
            </button>
          ) : (
            <button onClick={restart} style={btnStyle('endcall')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ transform: 'rotate(135deg)' }}>
                <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
              </svg>
              End call
            </button>
          )}
        </div>

        {callStarted && (
          <div style={{
            marginTop: 12, display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', gap: 8,
          }}>
            <button
              onClick={replay}
              disabled={status === 'loading' || status === 'playing'}
              style={{
                background: 'none', border: 'none',
                cursor: status === 'loading' || status === 'playing' ? 'default' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 4,
                fontSize: '0.8125rem',
                color: status === 'loading' || status === 'playing' ? 'var(--neutral-300)' : 'var(--text-secondary)',
                padding: 0, transition: 'color 0.15s',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="1 4 1 10 7 10"></polyline>
                <path d="M3.51 15a9 9 0 1 0 .49-4.5"></path>
              </svg>
              Replay prompt
            </button>
            {errorMsg && <span style={{ fontSize: '0.75rem', color: 'var(--color-error)' }}>{errorMsg}</span>}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'a', label: 'Option A', sublabel: 'Product first', flow: FLOW_A, flowLabel: FLOW_A_LABEL },
  { id: 'b', label: 'Option B', sublabel: 'Intent first',  flow: FLOW_B, flowLabel: FLOW_B_LABEL },
]

export default function IVRDemo() {
  const [activeTab, setActiveTab] = useState('a')
  const [modalFlow, setModalFlow] = useState(null)

  const current = TABS.find(t => t.id === activeTab)

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', padding: '40px 16px',
    }}>
      {/* Header */}
      <header style={{ width: '100%', maxWidth: 560, marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 6,
            background: 'var(--teal-900)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2C5.58 2 2 5.58 2 10s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 3a2 2 0 110 4 2 2 0 010-4zm0 11c-2.67 0-5.03-1.37-6.4-3.44C4.9 11.06 7.53 10 10 10s5.1 1.06 6.4 2.56C14.03 14.63 11.67 16 10 16z" fill="white"/>
            </svg>
          </div>
          <div>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.125rem', fontWeight: 700, color: 'var(--neutral-900)', lineHeight: 1.2 }}>
              ABC Insurance
            </h1>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.05em', textTransform: 'uppercase', fontWeight: 600 }}>
              IVR demo
            </p>
          </div>
        </div>
      </header>

      <main style={{ width: '100%', maxWidth: 560 }}>
        {/* Tabs */}
        <div style={{
          display: 'flex', gap: 2,
          background: 'var(--neutral-100)',
          borderRadius: '10px 10px 0 0',
          padding: 4,
          border: '1px solid var(--border-default)',
          borderBottom: 'none',
        }}>
          {TABS.map(tab => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1, padding: '10px 12px', borderRadius: 7,
                  border: 'none',
                  background: isActive ? 'var(--surface-card)' : 'transparent',
                  boxShadow: isActive ? 'var(--shadow-subtle)' : 'none',
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                }}
              >
                <span style={{
                  fontSize: '0.875rem', fontWeight: 700,
                  color: isActive ? 'var(--teal-900)' : 'var(--neutral-500)',
                  fontFamily: 'var(--font-sans)',
                }}>
                  {tab.label}
                </span>
                <span style={{
                  fontSize: '0.6875rem',
                  color: isActive ? 'var(--teal-700)' : 'var(--neutral-400)',
                  fontFamily: 'var(--font-sans)',
                }}>
                  {tab.sublabel}
                </span>
              </button>
            )
          })}
        </div>

        {/* Tree link */}
        <div style={{
          background: 'var(--blue-100)',
          border: '1px solid var(--blue-200)',
          borderTop: 'none',
          padding: '8px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
        }}>
          <button
            onClick={() => setModalFlow(current)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: '0.8125rem', fontWeight: 600,
              color: 'var(--blue-700)', fontFamily: 'var(--font-sans)',
              padding: 0,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="6" y1="3" x2="6" y2="15"></line>
              <circle cx="18" cy="6" r="3"></circle>
              <circle cx="6" cy="18" r="3"></circle>
              <path d="M18 9a9 9 0 0 1-9 9"></path>
            </svg>
            View dialog tree
          </button>
        </div>

        {/* Simulator */}
        <div style={{ marginTop: 0 }}>
          <IVRSimulator key={activeTab} flow={current.flow} />
        </div>

        <p style={{ marginTop: 16, fontSize: '0.75rem', color: 'var(--neutral-300)', textAlign: 'center' }}>
          Demo only. Not a live service.
        </p>
      </main>

      {/* Tree modal */}
      {modalFlow && (
        <TreeModal
          flow={modalFlow.flow}
          label={modalFlow.flowLabel}
          onClose={() => setModalFlow(null)}
        />
      )}
    </div>
  )
}

function btnStyle(variant) {
  const base = {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    gap: 8, width: '100%', padding: '10px 16px',
    borderRadius: 6, fontSize: '0.875rem', fontWeight: 600,
    fontFamily: 'var(--font-sans)', cursor: 'pointer',
    transition: 'background 0.15s, opacity 0.15s',
    minHeight: 44,
  }
  if (variant === 'call') return { ...base, background: '#219653', border: '1px solid #219653', color: 'white' }
  if (variant === 'endcall') return { ...base, background: 'var(--color-error)', border: '1px solid var(--color-error)', color: 'white' }
  if (variant === 'primary') return { ...base, background: 'var(--teal-900)', border: '1px solid var(--teal-900)', color: 'white' }
  return { ...base, background: 'var(--surface-card)', border: '1px solid var(--border-default)', color: 'var(--neutral-900)' }
}
