import React, { useState, useEffect, useRef, useCallback } from 'react';

/* ================================================================
   MOCK DATA — simulates ChromaDB retrieved chunks
   ================================================================ */
const CHUNK_POOL = [
  {
    id: 'WMO-1902480',
    relevance: 94,
    text: 'Float WMO-1902480 recorded anomalous temperature gradient at 400m depth on 2024-03-14. Surface temp 24.2°C vs thermocline at 8.1°C — delta exceeds 2.3°C above the 2010–2020 climatological mean.',
  },
  {
    id: 'WMO-6902915',
    relevance: 87,
    text: 'Salinity profile indicates intrusion of Antarctic Intermediate Water (AAIW) at 800–1000m. Core salinity minimum 34.28 PSU detected. Cross-reference with adjacent float confirms basin-wide signature.',
  },
  {
    id: 'WMO-3902183',
    relevance: 79,
    text: 'Dissolved oxygen saturation dropping below 15% in oxygen minimum zone (OMZ) at 650m depth. Trend consistent with expanding OMZ documented in Indian Ocean sector since 2018.',
  },
  {
    id: 'META-ARGO-v3.4',
    relevance: 71,
    text: 'ARGO float operational parameters: park depth 1000db, profile depth 2000db, cycle time 10 days. Quality control flags QC≥2 applied to all profiles in this query set.',
  },
  {
    id: 'WMO-5904312',
    relevance: 65,
    text: 'Mixed-layer depth shoaling observed in southern Indian Ocean gyre. MLD decreased from 82m to 54m over 6-month period. Possible link to increased stratification under anomalous SST forcing.',
  },
];

/* ================================================================
   MOCK AI RESPONSES
   ================================================================ */
const AI_RESPONSES = [
  'Based on retrieved ARGO telemetry, the Indian Ocean thermocline has deepened by approximately 12m compared to the seasonal baseline. Float WMO-1902480 shows the most pronounced anomaly at 400m depth — temperature 2.3°C above the 2010–2020 climatological mean. This pattern is consistent with a weakening Walker Circulation event. Recommend cross-referencing with ENSO index data from WMO-6902915 salinity records.',
  'Fleet status nominal: 12 of 12 floats operational. Last synchronisation 2 minutes ago. Three floats — WMO-1902480, WMO-6902915, WMO-3902183 — are flagged for elevated anomaly scores. The oxygen minimum zone expansion at WMO-3902183 warrants priority review. No communication dropouts in the last 72-hour window.',
  'The salinity intrusion signature in WMO-6902915 matches the Antarctic Intermediate Water layer that typically occupies 800–1000m in this sector. The core salinity minimum of 34.28 PSU is 0.12 PSU fresher than the decadal baseline, suggesting increased Antarctic meltwater input. This is corroborated by similar signatures in the adjacent float WMO-5904312 profile.',
];

let aiResponseIndex = 0;

/* ================================================================
   TYPEWRITER HOOK — character-by-character reveal
   ================================================================ */
function useTypewriter(text: string, speed = 14, enabled = false) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!enabled || !text) {
      setDisplayed(text);
      setDone(true);
      return;
    }
    setDisplayed('');
    setDone(false);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(interval);
        setDone(true);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed, enabled]);

  return { displayed, done };
}

/* ================================================================
   TYPES
   ================================================================ */
interface Message {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: string;
  animate?: boolean;
}

type Chunk = typeof CHUNK_POOL[0];

/* ================================================================
   CHAT OVERLAY — main export
   ================================================================ */
export default function ChatOverlay({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'ai',
      text: 'Deep Ocean Intelligence online. I have indexed 12 active ARGO floats across the Indian Ocean basin. Ask me anything about temperature profiles, salinity anomalies, oxygen minimum zones, or float operational status.',
      timestamp: new Date().toTimeString().slice(0, 8),
      animate: false,
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [activeChunks, setActiveChunks] = useState<Chunk[]>(CHUNK_POOL.slice(0, 3));
  const messagesEndRef = useRef<HTMLDivElement>(null);

  /* Scroll to bottom on new messages */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  /* Escape to close */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isThinking) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input.trim(),
      timestamp: new Date().toTimeString().slice(0, 8),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    /* Shuffle chunks to simulate new retrieval */
    const shuffled = [...CHUNK_POOL].sort(() => Math.random() - 0.5);
    setActiveChunks(shuffled.slice(0, 3 + Math.floor(Math.random() * 2)));

    setTimeout(() => {
      const response = AI_RESPONSES[aiResponseIndex % AI_RESPONSES.length];
      aiResponseIndex++;
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: response,
        timestamp: new Date().toTimeString().slice(0, 8),
        animate: true,
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsThinking(false);
    }, 1800 + Math.random() * 600);
  }, [input, isThinking]);

  return (
    <div
      style={{
        position:        'fixed',
        inset:           0,
        zIndex:          1000,
        backgroundColor: 'rgba(15,25,35,0.55)',
        display:         'flex',
        flexDirection:   'column',
        animation:       'overlayFadeIn 0.18s ease-out forwards',
      }}
    >
      {/* ============================================================
          HEADER
          ============================================================ */}
      <header
        style={{
          height:          64,
          flexShrink:      0,
          backgroundColor: 'var(--bg-header)',
          borderBottom:    '1px solid var(--border-ui)',
          display:         'flex',
          alignItems:      'center',
          padding:         '0 28px',
          gap:             16,
        }}
      >
        {/* Sonar avatar */}
        <SonarRing size={36} />

        {/* Title + status */}
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontFamily:    'var(--font-display)',
              fontSize:      14,
              fontWeight:    300,
              letterSpacing: '0.22em',
              color:         'var(--text-primary)',
              lineHeight:    1,
            }}
          >
            FLOATCHAT AI // DEEP OCEAN INTELLIGENCE
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
            <span className="status-dot active animate-pulse-glow" />
            <span
              style={{
                fontFamily:    'var(--font-mono)',
                fontSize:      9,
                letterSpacing: '0.18em',
                color:         'var(--accent-teal)',
              }}
            >
              ONLINE
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.10em' }}>
              ·  12 FLOATS INDEXED  ·  INDIAN OCEAN BASIN
            </span>
          </div>
        </div>

        {/* Close */}
        <CloseButton onClose={onClose} />
      </header>

      {/* ============================================================
          BODY — two-column
          ============================================================ */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ---- LEFT: Chat Thread (65%) ---- */}
        <div
          style={{
            flex:            '0 0 65%',
            display:         'flex',
            flexDirection:   'column',
            borderRight:     '1px solid var(--border-ui)',
            overflow:        'hidden',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {/* Messages scroll area */}
          <div
            style={{
              flex:          1,
              overflowY:     'auto',
              padding:       '28px 32px',
              display:       'flex',
              flexDirection: 'column',
              gap:           22,
            }}
          >
            {messages.map(msg => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            {isThinking && <ThinkingIndicator />}
            <div ref={messagesEndRef} />
          </div>

          {/* Input bar */}
          <div
            style={{
              flexShrink:      0,
              borderTop:       '1px solid var(--border-ui)',
              backgroundColor: 'var(--bg-header)',
              padding:         '14px 24px',
              display:         'flex',
              gap:             10,
              alignItems:      'flex-end',
            }}
          >
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
              }}
              placeholder="Query deep ocean intelligence..."
              rows={2}
              className="chat-input"
              style={{
                flex:         1,
                background:   'var(--bg-input)',
                border:       '1px solid var(--border-ui)',
                borderRadius: 6,
                color:        'var(--text-body)',
                fontFamily:   'var(--font-mono)',
                fontSize:     12,
                letterSpacing:'0.03em',
                padding:      '10px 14px',
                resize:       'none',
                lineHeight:   1.6,
                transition:   'border-color 150ms, box-shadow 150ms',
              }}
            />
            <SendButton onClick={handleSend} disabled={!input.trim() || isThinking} />
          </div>
        </div>

        {/* ---- RIGHT: Context Panel (35%) ---- */}
        <ContextPanel chunks={activeChunks} />
      </div>
    </div>
  );
}

/* ================================================================
   CHAT MESSAGE
   ================================================================ */
function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  const { displayed, done } = useTypewriter(message.text, 13, !!message.animate);
  const textToShow = message.animate ? displayed : message.text;

  return (
    <div
      style={{
        display:       'flex',
        flexDirection: isUser ? 'row-reverse' : 'row',
        gap:           12,
        alignItems:    'flex-start',
        animation:     'slide-in-up 0.22s ease-out forwards',
      }}
    >
      {/* AI avatar — sonar ring */}
      {!isUser && <SonarRing size={34} />}

      <div style={{ maxWidth: '78%', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {/* Label + timestamp */}
        <div
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      8,
            letterSpacing: '0.12em',
            color:         'var(--text-dim)',
            textAlign:     isUser ? 'right' : 'left',
          }}
        >
          {isUser ? 'OPERATOR' : 'ARGO-AI'} · {message.timestamp}
        </div>

        {/* Bubble */}
        <div
          style={{
            backgroundColor: isUser ? '#E5EFF8' : '#EDF1F7',
            border:          '1px solid var(--border-ui)',
            borderRight:     isUser ? '2px solid var(--accent-ocean)' : undefined,
            borderLeft:      !isUser ? '2px solid var(--border-ui)' : undefined,
            borderRadius:    isUser ? '12px 12px 4px 12px' : '4px 12px 12px 12px',
            padding:         '12px 16px',
          }}
        >
          <p
            style={{
              margin:        0,
              fontFamily:    isUser ? 'var(--font-mono)' : 'var(--font-body)',
              fontSize:      isUser ? 12 : 13,
              fontWeight:    isUser ? 400 : 300,
              letterSpacing: isUser ? '0.02em' : '0.01em',
              color:         'var(--text-primary)',
              lineHeight:    1.70,
            }}
          >
            {textToShow}
            {message.animate && !done && (
              <span
                className="animate-blink"
                style={{ color: 'var(--accent-ocean)', marginLeft: 1, fontWeight: 400 }}
              >
                ▋
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   THINKING INDICATOR — three dots
   ================================================================ */
function ThinkingIndicator() {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', animation: 'slide-in-up 0.22s ease-out forwards' }}>
      <SonarRing size={34} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '0.12em', color: 'var(--text-dim)' }}>
          ARGO-AI · processing
        </div>
        <div
          style={{
            backgroundColor: '#EDF1F7',
            border:          '1px solid var(--border-ui)',
            borderRadius:    '4px 12px 12px 12px',
            padding:         '14px 20px',
            display:         'flex',
            alignItems:      'center',
            gap:             7,
          }}
        >
          {[0, 1, 2].map(i => (
            <div
              key={i}
              style={{
                width:        6,
                height:       6,
                borderRadius: '50%',
                background:   'var(--accent-ocean)',
                animation:    `pulse-glow 1.1s ease-in-out ${i * 0.22}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   CONTEXT PANEL — right column
   ================================================================ */
function ContextPanel({ chunks }: { chunks: Chunk[] }) {
  return (
    <div
      style={{
        flex:            '0 0 35%',
        display:         'flex',
        flexDirection:   'column',
        backgroundColor: '#EDF1F7',
        overflow:        'hidden',
        borderLeft:      '1px solid var(--border-ui)',
      }}
    >
      {/* Panel header */}
      <div
        style={{
          flexShrink:  0,
          padding:     '16px 22px',
          borderBottom:'1px solid var(--border-ui)',
          display:     'flex',
          alignItems:  'center',
          justifyContent: 'space-between',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div>
          <div
            style={{
              fontFamily:    'var(--font-display)',
              fontSize:      9,
              fontWeight:    400,
              letterSpacing: '0.22em',
              color:         'var(--accent-ocean)',
            }}
          >
            RETRIEVED CONTEXT
          </div>
          <div
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      8,
              letterSpacing: '0.10em',
              color:         'var(--text-dim)',
              marginTop:     3,
            }}
          >
            CHROMADB · VECTOR SEARCH
          </div>
        </div>
        <div
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      9,
            letterSpacing: '0.10em',
            color:         'var(--text-muted)',
            background:    'var(--bg-input)',
            border:        '1px solid var(--border-ui)',
            borderRadius:  4,
            padding:       '3px 9px',
          }}
        >
          {chunks.length} CHUNKS
        </div>
      </div>

      {/* Chunks */}
      <div
        style={{
          flex:          1,
          overflowY:     'auto',
          padding:       '16px 16px',
          display:       'flex',
          flexDirection: 'column',
          gap:           10,
        }}
      >
        {chunks.map((chunk, i) => (
          <ContextChunk key={`${chunk.id}-${i}`} chunk={chunk} rank={i + 1} />
        ))}
      </div>

      {/* Footer */}
      <div
        style={{
          flexShrink:  0,
          borderTop:   '1px solid var(--border-ui)',
          padding:     '10px 20px',
          display:     'flex',
          alignItems:  'center',
          gap:         8,
        }}
      >
        <div
          style={{
            width:        5,
            height:       5,
            borderRadius: '50%',
            background:   'var(--accent-ocean)',
          }}
        />
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      8,
            letterSpacing: '0.10em',
            color:         'var(--text-dim)',
          }}
        >
          SEMANTIC SIMILARITY · COSINE DISTANCE
        </span>
      </div>
    </div>
  );
}

/* ================================================================
   CONTEXT CHUNK CARD
   ================================================================ */
function ContextChunk({ chunk, rank }: { chunk: Chunk; rank: number }) {
  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        border:          '1px solid var(--border-ui)',
        borderRadius:    6,
        padding:         '11px 13px',
        display:         'flex',
        flexDirection:   'column',
        gap:             8,
        animation:       'slide-in-up 0.28s ease-out forwards',
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      9,
            letterSpacing: '0.12em',
            color:         'var(--accent-ocean)',
            background:    'rgba(11,126,200,0.08)',
            border:        '1px solid rgba(11,126,200,0.20)',
            borderRadius:  3,
            padding:       '2px 7px',
            whiteSpace:    'nowrap',
          }}
        >
          #{rank} · {chunk.id}
        </div>
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      11,
            fontWeight:    500,
            letterSpacing: '0.04em',
            color:         chunk.relevance >= 85
              ? 'var(--accent-ocean)'
              : chunk.relevance >= 70
              ? 'var(--accent-teal)'
              : 'var(--text-muted)',
            flexShrink:    0,
          }}
        >
          {chunk.relevance}%
        </span>
      </div>

      {/* Relevance bar */}
      <div
        style={{
          height:          3,
          borderRadius:    2,
          backgroundColor: '#CDD7E2',
          overflow:        'hidden',
        }}
      >
        <div
          style={{
            height:       '100%',
            width:        `${chunk.relevance}%`,
            borderRadius: 2,
            background:   'var(--accent-ocean)',
            transition:   'width 0.55s cubic-bezier(0.4,0,0.2,1)',
          }}
        />
      </div>

      {/* Text preview — 3-line clamp */}
      <p
        style={{
          margin:             0,
          fontFamily:         'var(--font-mono)',
          fontSize:           10,
          letterSpacing:      '0.02em',
          color:              'var(--text-muted)',
          lineHeight:         1.65,
          display:            '-webkit-box',
          WebkitLineClamp:    3,
          WebkitBoxOrient:    'vertical' as const,
          overflow:           'hidden',
        }}
      >
        {chunk.text}
      </p>
    </div>
  );
}

/* ================================================================
   SONAR RING — reusable avatar / beacon
   ================================================================ */
function SonarRing({ size }: { size: number }) {
  const inner = Math.round(size * 0.57);
  const dot   = Math.round(size * 0.24);

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div
        style={{
          position:     'absolute',
          inset:        0,
          borderRadius: '50%',
          border:       '1px solid rgba(11,126,200,0.30)',
        }}
      />
      <div
        className="animate-sonar-ping"
        style={{
          position:     'absolute',
          top:          (size - inner) / 2,
          left:         (size - inner) / 2,
          width:        inner,
          height:       inner,
          borderRadius: '50%',
          border:       '1px solid rgba(11,126,200,0.45)',
        }}
      />
      <div
        style={{
          position:       'absolute',
          inset:          0,
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width:        dot,
            height:       dot,
            borderRadius: '50%',
            background:   'var(--accent-ocean)',
          }}
        />
      </div>
    </div>
  );
}

/* ================================================================
   CLOSE BUTTON
   ================================================================ */
function CloseButton({ onClose }: { onClose: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background:    hov ? 'rgba(220,74,47,0.06)' : 'none',
        border:        `1px solid ${hov ? 'rgba(220,74,47,0.35)' : 'var(--border-ui)'}`,
        borderRadius:  5,
        color:         hov ? 'var(--accent-coral)' : 'var(--text-muted)',
        cursor:        'pointer',
        padding:       '6px 14px',
        fontFamily:    'var(--font-mono)',
        fontSize:      9,
        letterSpacing: '0.14em',
        display:       'flex',
        alignItems:    'center',
        gap:           8,
        transition:    'all 140ms',
        flexShrink:    0,
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 12, height: 12 }}>
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
      CLOSE  [ESC]
    </button>
  );
}

/* ================================================================
   SEND BUTTON
   ================================================================ */
function SendButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        flexShrink:    0,
        height:        62,
        width:         72,
        background:    disabled
          ? '#CDD7E2'
          : hov ? '#0967AA' : 'var(--accent-ocean)',
        border:        'none',
        borderRadius:  6,
        color:         disabled ? 'var(--text-dim)' : '#FFFFFF',
        fontFamily:    'var(--font-mono)',
        fontSize:      9,
        letterSpacing: '0.14em',
        cursor:        disabled ? 'not-allowed' : 'pointer',
        display:       'flex',
        flexDirection: 'column',
        alignItems:    'center',
        justifyContent:'center',
        gap:           5,
        transition:    'all 150ms',
        boxShadow:     disabled ? 'none' : '0 1px 4px rgba(11,126,200,0.30)',
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 14, height: 14 }}>
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
      SEND
    </button>
  );
}
