import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';

const ChatOverlay = dynamic(() => import('./ChatOverlay'), { ssr: false });

/* ================================================================
   NAV ITEMS
   ================================================================ */
const NAV_ITEMS = [
  {
    href: '/',
    label: 'Control',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    href: '/map',
    label: 'Map',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <path d="M9 3L3 7v14l6-4 6 4 6-4V3l-6 4-6-4z" />
        <line x1="9" y1="3" x2="9" y2="17" />
        <line x1="15" y1="7" x2="15" y2="21" />
      </svg>
    ),
  },
  {
    href: '/profile',
    label: 'Profiles',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <polyline points="2,12 5,12 7,6 9,18 11,8 13,16 15,10 17,14 19,12 22,12" />
      </svg>
    ),
  },
  {
    href: '/timeseries',
    label: 'Time Series',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <polyline points="22,12 18,12 15,21 9,3 6,12 2,12" />
      </svg>
    ),
  },
  {
    href: '/fleet',
    label: 'Data',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      </svg>
    ),
  },
  {
    href: '/upload',
    label: 'Upload',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <polyline points="16,16 12,12 8,16" />
        <line x1="12" y1="12" x2="12" y2="21" />
        <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" />
      </svg>
    ),
  },
  {
    href: '/info',
    label: 'Info',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" strokeWidth={2} />
      </svg>
    ),
  },
  {
    href: '/chat',
    label: 'Chat',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 17, height: 17, flexShrink: 0 }}>
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
      </svg>
    ),
  },
];

/* ================================================================
   LAYOUT
   ================================================================ */
interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function DashboardLayout({ children, title = 'FloatChat' }: DashboardLayoutProps) {
  const router = useRouter();
  const [chatOpen, setChatOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-app)' }}>
      {chatOpen && <ChatOverlay onClose={() => setChatOpen(false)} />}
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}

      {/* ============================================================
          LEFT SIDEBAR — fixed 240px, dark ocean background
          ============================================================ */}
      <aside
        className="sidebar-desktop animate-load-sidebar"
        style={{
          width:           240,
          flexShrink:      0,
          display:         'flex',
          flexDirection:   'column',
          backgroundColor: 'var(--bg-sidebar)',
          borderRight:     '1px solid #CBD5E1',
          overflow:        'hidden',
          zIndex:          30,
        }}
      >
        {/* Logo */}
        <div
          style={{
            height:       64,
            flexShrink:   0,
            display:      'flex',
            alignItems:   'center',
            gap:          12,
            padding:      '0 20px',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <SonarBeacon />
          <div style={{ lineHeight: 1 }}>
            <div
              style={{
                fontFamily:    'var(--font-display)',
                fontSize:      11,
                fontWeight:    400,
                letterSpacing: '0.22em',
                color:         '#5DCAA5',
              }}
            >
              FLOATCHAT
            </div>
            <div
              style={{
                fontFamily:    'var(--font-mono)',
                fontSize:      8,
                letterSpacing: '0.14em',
                color:         'var(--text-sidebar-muted)',
                marginTop:     3,
              }}
            >
              ARGO v2.0
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav
          style={{
            flex:          1,
            display:       'flex',
            flexDirection: 'column',
            padding:       '10px 0',
            overflowY:     'auto',
          }}
        >
          {NAV_ITEMS.map(item => {
            if (item.href === '/chat') {
              return (
                <SidebarChatItem
                  key={item.href}
                  label={item.label}
                  onClick={() => setChatOpen(true)}
                >
                  {item.icon}
                </SidebarChatItem>
              );
            }
            const active = router.pathname === item.href;
            return (
              <SidebarNavItem
                key={item.href}
                href={item.href}
                label={item.label}
                active={active}
              >
                {item.icon}
              </SidebarNavItem>
            );
          })}
        </nav>

        {/* System status footer */}
        <div
          style={{
            borderTop:      '1px solid rgba(255,255,255,0.07)',
            height:         48,
            flexShrink:     0,
            display:        'flex',
            alignItems:     'center',
            padding:        '0 20px',
            gap:            8,
          }}
        >
          <span className="status-dot active" style={{ flexShrink: 0 }} />
          <span
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      8,
              letterSpacing: '0.12em',
              color:         '#5DCAA5',
              whiteSpace:    'nowrap',
            }}
          >
            SYSTEM NOMINAL
          </span>
        </div>
      </aside>

      {/* ============================================================
          MOBILE BOTTOM NAV
          ============================================================ */}
      <nav className="bottom-nav">
        {NAV_ITEMS.map(item => {
          if (item.href === '/chat') {
            return (
              <button
                key="chat"
                className="bottom-nav-item"
                onClick={() => setChatOpen(true)}
              >
                {item.icon}
                <span>Chat</span>
              </button>
            );
          }
          const active = router.pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`bottom-nav-item${active ? ' active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* ============================================================
          MAIN COLUMN: HEADER + CONTENT
          ============================================================ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* ---- HEADER ---- */}
        <header
          className="animate-load-header"
          style={{
            height:          56,
            flexShrink:      0,
            backgroundColor: 'var(--bg-header)',
            borderBottom:    '1px solid var(--border-ui)',
            display:         'flex',
            alignItems:      'center',
            padding:         '0 24px',
            gap:             16,
          }}
        >
          {/* LEFT — logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <span
              style={{
                fontFamily:    'var(--font-display)',
                fontSize:      13,
                fontWeight:    400,
                letterSpacing: '0.15em',
                color:         'var(--text-primary)',
              }}
            >
              FLOATCHAT
            </span>
            <span
              style={{
                fontFamily:    'var(--font-mono)',
                fontSize:      8,
                letterSpacing: '0.10em',
                color:         'var(--text-dim)',
                border:        '1px solid var(--border-ui)',
                borderRadius:  3,
                padding:       '2px 5px',
                lineHeight:    1.6,
              }}
            >
              v2.0
            </span>
          </div>

          {/* Separator */}
          <div style={{ width: 1, height: 18, background: 'var(--border-ui)', flexShrink: 0 }} />

          {/* CENTER — status chips */}
          <div
            style={{
              flex:           1,
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              gap:            0,
            }}
          >
            <StatusChip label="450 FLOATS ACTIVE" bright pulse />
            <ChipDivider />
            <StatusChip label="INDIAN OCEAN" />
            <ChipDivider />
            <StatusChip label="SYNC: 2m ago" dim />
          </div>

          {/* RIGHT — actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <UploadButton onClick={() => router.push('/upload')} />
            <ChatButton onClick={() => setChatOpen(true)} />
            <SettingsButton onClick={() => setSettingsOpen(true)} />
          </div>
        </header>

        {/* CONTENT AREA */}
        <main
          className="animate-load-main main-content-area"
          style={{
            flex:            1,
            overflowY:       'auto',
            position:        'relative',
            backgroundColor: 'var(--bg-app)',
          }}
        >
          <div style={{ position: 'relative', zIndex: 1, minHeight: '100%' }}>{children}</div>
        </main>
      </div>
    </div>
  );
}

/* ================================================================
   SUB-COMPONENTS
   ================================================================ */

function SonarBeacon() {
  return (
    <div style={{ position: 'relative', width: 28, height: 28, flexShrink: 0 }}>
      <div
        style={{
          position:     'absolute',
          inset:        0,
          borderRadius: '50%',
          border:       '1px solid rgba(93,202,165,0.35)',
        }}
      />
      <div
        className="animate-sonar-ping"
        style={{
          position:     'absolute',
          inset:        4,
          borderRadius: '50%',
          border:       '1px solid rgba(93,202,165,0.40)',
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
            width:        6,
            height:       6,
            borderRadius: '50%',
            background:   '#5DCAA5',
          }}
        />
      </div>
    </div>
  );
}

function SidebarNavItem({
  href,
  label,
  active,
  children,
}: {
  href: string;
  label: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      style={{
        display:        'flex',
        alignItems:     'center',
        gap:            12,
        height:         42,
        paddingLeft:    18,
        paddingRight:   12,
        borderLeft:     active
          ? '2px solid var(--sidebar-active-border)'
          : '2px solid transparent',
        background:     active
          ? 'var(--sidebar-active-bg)'
          : 'transparent',
        color:          active
          ? '#FFFFFF'
          : 'var(--text-sidebar-muted)',
        textDecoration: 'none',
        transition:     'all 140ms',
        whiteSpace:     'nowrap',
      }}
      onMouseEnter={e => {
        if (!active) {
          (e.currentTarget as HTMLAnchorElement).style.background = 'var(--sidebar-hover-bg)';
          (e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-sidebar)';
        }
      }}
      onMouseLeave={e => {
        if (!active) {
          (e.currentTarget as HTMLAnchorElement).style.background = 'transparent';
          (e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-sidebar-muted)';
        }
      }}
    >
      <span style={{ lineHeight: 0, flexShrink: 0, opacity: active ? 1 : 0.6 }}>
        {children}
      </span>
      <span
        style={{
          fontFamily:    'var(--font-body)',
          fontSize:      13,
          fontWeight:    active ? 500 : 400,
          letterSpacing: '0.01em',
          flex:          1,
        }}
      >
        {label}
      </span>
      {active && (
        <div
          style={{
            width:        5,
            height:       5,
            borderRadius: '50%',
            background:   'var(--sidebar-active-border)',
            flexShrink:   0,
          }}
        />
      )}
    </Link>
  );
}

function SidebarChatItem({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display:        'flex',
        alignItems:     'center',
        gap:            12,
        height:         42,
        paddingLeft:    18,
        paddingRight:   12,
        borderLeft:     '2px solid transparent',
        background:     hov ? 'var(--sidebar-hover-bg)' : 'transparent',
        color:          hov ? 'var(--text-sidebar)' : 'var(--text-sidebar-muted)',
        border:         'none',
        cursor:         'pointer',
        width:          '100%',
        transition:     'all 140ms',
        whiteSpace:     'nowrap',
      }}
    >
      <span style={{ lineHeight: 0, flexShrink: 0, opacity: 0.6 }}>{children}</span>
      <span
        style={{
          fontFamily:    'var(--font-body)',
          fontSize:      13,
          fontWeight:    400,
          letterSpacing: '0.01em',
          flex:          1,
          textAlign:     'left',
        }}
      >
        {label}
      </span>
    </button>
  );
}

function StatusChip({
  label,
  bright: _bright,
  dim: _dim,
  pulse,
}: {
  label: string;
  bright?: boolean;
  dim?: boolean;
  pulse?: boolean;
}) {

  return (
    <div
      className={pulse ? 'animate-pulse-glow' : ''}
      style={{
        fontFamily:    'var(--font-mono)',
        fontSize:      10,
        fontWeight:    500,
        letterSpacing: '0.09em',
        color:         '#334155',
        padding:       '0 16px',
        whiteSpace:    'nowrap',
      }}
    >
      {label}
    </div>
  );
}

function ChipDivider() {
  return (
    <div
      style={{
        width:      1,
        height:     14,
        background: 'var(--border-ui)',
        flexShrink: 0,
      }}
    />
  );
}

function UploadButton({ onClick }: { onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        fontFamily:    'var(--font-mono)',
        fontSize:      9,
        letterSpacing: '0.12em',
        color:         hov ? 'var(--accent-ocean)' : 'var(--text-muted)',
        background:    hov ? 'rgba(11,126,200,0.06)' : 'transparent',
        border:        `1px solid ${hov ? 'rgba(11,126,200,0.30)' : 'var(--border-ui)'}`,
        borderRadius:  6,
        padding:       '5px 11px',
        cursor:        'pointer',
        display:       'flex',
        alignItems:    'center',
        gap:           6,
        transition:    'all 140ms',
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 12, height: 12 }}>
        <polyline points="16,16 12,12 8,16" />
        <line x1="12" y1="12" x2="12" y2="21" />
        <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" />
      </svg>
      UPLOAD DATA
    </button>
  );
}

function ChatButton({ onClick }: { onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        fontFamily:    'var(--font-mono)',
        fontSize:      9,
        letterSpacing: '0.12em',
        color:         '#FFFFFF',
        background:    hov ? '#0A6DAE' : 'var(--accent-ocean)',
        border:        'none',
        borderRadius:  6,
        padding:       '5px 12px',
        cursor:        'pointer',
        display:       'flex',
        alignItems:    'center',
        gap:           6,
        transition:    'background 140ms',
        boxShadow:     '0 1px 4px rgba(11,126,200,0.30)',
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 12, height: 12 }}>
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
      </svg>
      CHAT
    </button>
  );
}

function SettingsButton({ onClick }: { onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background:   'none',
        border:       'none',
        cursor:       'pointer',
        color:        hov ? 'var(--text-muted)' : 'var(--text-dim)',
        lineHeight:   0,
        padding:      6,
        borderRadius: 6,
        transition:   'color 140ms',
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 16, height: 16 }}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
      </svg>
    </button>
  );
}

/* ================================================================
   SETTINGS PANEL
   ================================================================ */
function SettingsPanel({ onClose }: { onClose: () => void }) {
  const [showTraj, setShowTraj] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';
  const maskedUrl = backendUrl.replace(/^(https?:\/\/[^/]{0,4}).*/, '$1••••');

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.18)',
          zIndex: 499,
        }}
      />

      {/* Panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0,
        width: 320, height: '100vh',
        background: '#FFFFFF',
        borderLeft: '1px solid #CBD5E1',
        zIndex: 500,
        display: 'flex', flexDirection: 'column',
        fontFamily: 'var(--font-body)',
      }}>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px', height: 56, flexShrink: 0,
          borderBottom: '1px solid #E2E8F0',
        }}>
          <span style={{
            fontFamily: 'var(--font-display)', fontSize: 11,
            letterSpacing: '0.22em', color: 'var(--text-primary)',
          }}>
            SETTINGS
          </span>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', lineHeight: 0, padding: 4,
              borderRadius: 4,
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 16, height: 16 }}>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 28 }}>

          {/* Section 1 — DATA SOURCE */}
          <div>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.18em',
              color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 12,
            }}>
              Data Source
            </div>
            <div style={{
              border: '1px solid #E2E8F0', borderRadius: 6, padding: '12px 14px',
              display: 'flex', flexDirection: 'column', gap: 6,
            }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>Backend URL</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 11,
                  color: 'var(--text-primary)', flex: 1,
                }}>
                  {maskedUrl}
                </span>
                <span style={{
                  width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                  background: backendUrl ? '#22C55E' : '#EF4444',
                  boxShadow: backendUrl ? '0 0 0 2px rgba(34,197,94,0.20)' : '0 0 0 2px rgba(239,68,68,0.20)',
                }} />
              </div>
            </div>
          </div>

          {/* Section 2 — DISPLAY */}
          <div>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.18em',
              color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 12,
            }}>
              Display
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Show float trajectories on map', value: showTraj,    set: setShowTraj },
                { label: 'Auto-refresh dashboard',         value: autoRefresh, set: setAutoRefresh },
              ].map(({ label, value, set }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.4 }}>{label}</span>
                  <button
                    onClick={() => set(!value)}
                    style={{
                      width: 36, height: 20, borderRadius: 10, flexShrink: 0,
                      background: value ? 'var(--accent-ocean)' : '#CBD5E1',
                      border: 'none', cursor: 'pointer', position: 'relative',
                      transition: 'background 0.18s ease',
                    }}
                  >
                    <span style={{
                      position: 'absolute', top: 3,
                      left: value ? 19 : 3,
                      width: 14, height: 14, borderRadius: '50%',
                      background: '#FFFFFF',
                      transition: 'left 0.18s ease',
                      display: 'block',
                    }} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3 — ABOUT */}
          <div>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.18em',
              color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 12,
            }}>
              About
            </div>
            <div style={{
              border: '1px solid #E2E8F0', borderRadius: 6, padding: '14px',
              display: 'flex', flexDirection: 'column', gap: 8,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  fontFamily: 'var(--font-display)', fontSize: 11,
                  letterSpacing: '0.16em', color: 'var(--text-primary)',
                }}>
                  FloatChat
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '0.10em',
                  color: 'var(--text-dim)', border: '1px solid #E2E8F0',
                  borderRadius: 3, padding: '1px 5px',
                }}>
                  v2.0
                </span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Built with Next.js, ChromaDB, Groq LLaMA 3.3
              </div>
              <a
                href="https://github.com/JasnoorKaur02/floatchat-v2"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10,
                  color: 'var(--accent-ocean)', letterSpacing: '0.06em',
                  textDecoration: 'none',
                }}
              >
                GitHub →
              </a>
            </div>
          </div>
        </div>

        {/* Footer close button */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #E2E8F0', flexShrink: 0 }}>
          <button
            onClick={onClose}
            style={{
              width: '100%', padding: '9px 0',
              fontFamily: 'var(--font-display)', fontSize: 9,
              letterSpacing: '0.16em', textTransform: 'uppercase',
              color: 'var(--text-muted)', background: 'transparent',
              border: '1px solid #E2E8F0', borderRadius: 4, cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--accent-ocean)';
              e.currentTarget.style.color = 'var(--accent-ocean)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#E2E8F0';
              e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            CLOSE SETTINGS
          </button>
        </div>
      </div>
    </>
  );
}
