import { useState, useEffect, useRef, useCallback } from 'react'
import { IVR_FLOW } from '../lib/ivrFlow'

// Audio cache — avoid re-fetching the same prompt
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

// Derive the visible button set from a node
function getButtons(node) {
  if (!node.options) return []
  return Object.entries(node.options).map(([key, targetId]) => {
    const target = IVR_FLOW[targetId]
    return { key, targetId, label: buttonLabel(key, targetId) }
  })
}

function buttonLabel(key, targetId) {
  if (key === '0') return 'Speak to a specialist'
  if (key === '9') return 'Go back'
  // Derive a short label from the target node id
  const labels = {
    motor:                  'Motor insurance',
    home:                   'Home insurance',
    motor_claim:            'Lodge a claim',
    motor_payment:          'Make a payment',
    motor_update:           'Update policy details',
    motor_claim_new:        'Report a new incident',
    motor_claim_followup:   'Follow up on a claim',
    motor_payment_excess:   'Pay my excess',
    motor_payment_premium:  'Pay an outstanding premium',
    motor_update_vehicle:   'Update vehicle details',
    motor_update_contact:   'Update contact details',
    home_claim:             'Lodge a claim',
    home_payment:           'Make a payment',
    home_update:            'Update policy details',
    home_claim_storm:       'Storm or flood damage',
    home_claim_breakin:     'Break-in or theft',
    home_claim_followup:    'Follow up on a claim',
    home_payment_excess:    'Pay my excess',
    home_payment_premium:   'Pay an outstanding premium',
    home_update_property:   'Update property details',
    home_update_contact:    'Update contact details',
    specialist_hold:        'Speak to a specialist',
  }
  return labels[targetId] || targetId
}

function BreadcrumbTrail({ history }) {
  if (history.length === 0) return null
  const crumbs = history.map(id => {
    const crumbLabels = {
      main: 'Main menu',
      motor: 'Motor insurance',
      home: 'Home insurance',
      motor_claim: 'Lodge a claim',
      motor_payment: 'Make a payment',
      motor_update: 'Update policy',
      home_claim: 'Lodge a claim',
      home_payment: 'Make a payment',
      home_update: 'Update policy',
    }
    return crumbLabels[id] || id
  })

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 'var(--space-xs)',
      flexWrap: 'wrap',
      fontSize: '0.75rem',
      color: 'var(--text-secondary)',
      marginBottom: 'var(--space-md)',
    }}>
      {crumbs.map((crumb, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
          {i > 0 && <span style={{ color: 'var(--neutral-300)' }}>›</span>}
          <span>{crumb}</span>
        </span>
      ))}
    </div>
  )
}

function AudioWave({ playing }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '3px',
      height: '20px',
    }}>
      {[1, 2, 3, 4, 5].map(i => (
        <div
          key={i}
          style={{
            width: '3px',
            borderRadius: '2px',
            background: 'var(--color-primary)',
            height: playing ? `${8 + (i % 3) * 6}px` : '4px',
            transition: playing ? `height ${0.2 + i * 0.07}s ease-in-out` : 'height 0.2s ease',
            animation: playing ? `wave-${i} ${0.8 + i * 0.1}s ease-in-out infinite alternate` : 'none',
          }}
        />
      ))}
      <style>{`
        @keyframes wave-1 { from { height: 4px } to { height: 16px } }
        @keyframes wave-2 { from { height: 8px } to { height: 20px } }
        @keyframes wave-3 { from { height: 12px } to { height: 8px } }
        @keyframes wave-4 { from { height: 6px } to { height: 18px } }
        @keyframes wave-5 { from { height: 10px } to { height: 6px } }
        @media (prefers-reduced-motion: reduce) {
          @keyframes wave-1, @keyframes wave-2, @keyframes wave-3,
          @keyframes wave-4, @keyframes wave-5 { from {} to {} }
        }
      `}</style>
    </div>
  )
}

export default function IVRDemo() {
  const [currentId, setCurrentId] = useState('main')
  const [history, setHistory] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | playing | error
  const [errorMsg, setErrorMsg] = useState(null)
  const audioRef = useRef(null)

  const node = IVR_FLOW[currentId]

  const playPrompt = useCallback(async (text) => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setStatus('loading')
    setErrorMsg(null)
    try {
      const url = await fetchAudio(text)
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => setStatus('idle')
      audio.onerror = () => {
        setStatus('error')
        setErrorMsg('Audio playback failed.')
      }
      setStatus('playing')
      await audio.play()
    } catch {
      setStatus('error')
      setErrorMsg('Could not load audio. Check that the TTS service is configured.')
    }
  }, [])

  // Play prompt whenever the node changes
  useEffect(() => {
    if (node) playPrompt(node.prompt)
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [currentId])

  function navigate(targetId) {
    if (status === 'loading') return
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setHistory(prev => [...prev, currentId])
    setCurrentId(targetId)
  }

  function restart() {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setHistory([])
    setCurrentId('main')
    setStatus('idle')
    setErrorMsg(null)
  }

  function replay() {
    playPrompt(node.prompt)
  }

  const buttons = getButtons(node)
  const isTerminal = !!node.terminal

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: 'var(--space-2xl) var(--space-md)',
    }}>

      {/* Header */}
      <header style={{
        width: '100%',
        maxWidth: '560px',
        marginBottom: 'var(--space-2xl)',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-md)',
          marginBottom: 'var(--space-xs)',
        }}>
          {/* Logo mark */}
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-default)',
            background: 'var(--teal-900)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2C5.58 2 2 5.58 2 10s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 3a2 2 0 110 4 2 2 0 010-4zm0 11c-2.67 0-5.03-1.37-6.4-3.44C4.9 11.06 7.53 10 10 10s5.1 1.06 6.4 2.56C14.03 14.63 11.67 16 10 16z" fill="white"/>
            </svg>
          </div>
          <div>
            <h1 style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.125rem',
              fontWeight: 700,
              color: 'var(--neutral-900)',
              lineHeight: 1.2,
            }}>ABC Insurance</h1>
            <p style={{
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              fontWeight: 600,
            }}>IVR demo</p>
          </div>
        </div>
      </header>

      {/* Phone handset card */}
      <main style={{
        width: '100%',
        maxWidth: '560px',
      }}>
        {/* Handset shell */}
        <div style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--border-default)',
          borderRadius: '16px',
          boxShadow: 'var(--shadow-elevated)',
          overflow: 'hidden',
        }}>

          {/* Status bar — mimics a phone screen header */}
          <div style={{
            background: 'var(--teal-900)',
            padding: 'var(--space-md) var(--space-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
              <div style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: status === 'playing' ? '#6FCF97'
                          : status === 'loading' ? '#FFD770'
                          : status === 'error'   ? '#D64545'
                          : 'var(--teal-500)',
                transition: 'background 0.2s',
              }} />
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.7)',
                letterSpacing: '0.04em',
              }}>
                {status === 'playing' ? 'Playing' :
                 status === 'loading' ? 'Connecting...' :
                 status === 'error'   ? 'Error' :
                 'Ready'}
              </span>
            </div>
            <AudioWave playing={status === 'playing'} />
          </div>

          {/* Screen area */}
          <div style={{
            padding: 'var(--space-lg)',
            borderBottom: '1px solid var(--border-default)',
            minHeight: '140px',
          }}>
            <BreadcrumbTrail history={history} />
            <p style={{
              fontSize: '1rem',
              lineHeight: 1.65,
              color: 'var(--neutral-700)',
            }}>
              {node.prompt}
            </p>
          </div>

          {/* Button pad */}
          <div style={{ padding: 'var(--space-lg)' }}>

            {isTerminal ? (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-sm)',
              }}>
                <div style={{
                  background: 'var(--teal-100)',
                  border: '1px solid var(--teal-200)',
                  borderRadius: 'var(--radius-default)',
                  padding: 'var(--space-sm) var(--space-md)',
                  fontSize: '0.8125rem',
                  color: 'var(--teal-900)',
                  textAlign: 'center',
                  marginBottom: 'var(--space-sm)',
                }}>
                  End of flow
                </div>
                <button onClick={restart} style={btnStyle('primary')}>
                  Start over
                </button>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-sm)',
              }}>
                {buttons.map(({ key, targetId, label }) => (
                  <button
                    key={key}
                    onClick={() => navigate(targetId)}
                    disabled={status === 'loading'}
                    style={btnStyle(key === '9' ? 'ghost' : key === '0' ? 'secondary' : 'default')}
                  >
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      background: key === '9' ? 'transparent'
                                : key === '0' ? 'rgba(255,255,255,0.2)'
                                : 'var(--teal-100)',
                      color: key === '9' ? 'var(--text-secondary)'
                           : key === '0' ? 'white'
                           : 'var(--teal-900)',
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      flexShrink: 0,
                    }}>
                      {key}
                    </span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Replay and error row */}
            <div style={{
              marginTop: 'var(--space-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-sm)',
            }}>
              <button
                onClick={replay}
                disabled={status === 'loading' || status === 'playing'}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: status === 'loading' || status === 'playing' ? 'default' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-xs)',
                  fontSize: '0.8125rem',
                  color: status === 'loading' || status === 'playing'
                    ? 'var(--neutral-300)'
                    : 'var(--text-secondary)',
                  padding: '0',
                  transition: 'color 0.15s',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="1 4 1 10 7 10"></polyline>
                  <path d="M3.51 15a9 9 0 1 0 .49-4.5"></path>
                </svg>
                Replay prompt
              </button>

              {errorMsg && (
                <span style={{
                  fontSize: '0.75rem',
                  color: 'var(--color-error)',
                }}>
                  {errorMsg}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer note */}
        <p style={{
          marginTop: 'var(--space-lg)',
          fontSize: '0.75rem',
          color: 'var(--neutral-300)',
          textAlign: 'center',
        }}>
          Demo only. Not a live service.
        </p>
      </main>
    </div>
  )
}

function btnStyle(variant) {
  const base = {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-sm)',
    width: '100%',
    padding: '10px var(--space-md)',
    borderRadius: 'var(--radius-default)',
    fontSize: '0.875rem',
    fontWeight: 600,
    fontFamily: 'var(--font-sans)',
    cursor: 'pointer',
    transition: 'background 0.15s, border-color 0.15s, opacity 0.15s',
    textAlign: 'left',
    minHeight: '44px',
  }
  if (variant === 'primary') return {
    ...base,
    background: 'var(--teal-900)',
    border: '1px solid var(--teal-900)',
    color: 'white',
    justifyContent: 'center',
  }
  if (variant === 'secondary') return {
    ...base,
    background: 'var(--color-action)',
    border: '1px solid var(--color-action)',
    color: 'white',
  }
  if (variant === 'ghost') return {
    ...base,
    background: 'transparent',
    border: '1px solid var(--border-default)',
    color: 'var(--text-secondary)',
  }
  return {
    ...base,
    background: 'var(--surface-card)',
    border: '1px solid var(--border-default)',
    color: 'var(--neutral-900)',
  }
}
