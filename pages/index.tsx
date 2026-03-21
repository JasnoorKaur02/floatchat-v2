import { useState, useEffect } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import type { ArgoFloat, FloatStatus } from '@/data/floats';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

/* ================================================================
   API FLOAT TYPE  (from backend /floats endpoint)
   ================================================================ */
interface ApiFloat {
  floatId: string;
  lat: number;
  lon: number;
  temp: number;
  salinity: number;
  depth: number;
  date: string;
  region: string;
  program: string;
}

const REGION_COLORS: Record<string, string> = {
  'Arabian Sea':    '#F59E0B',
  'Bay of Bengal':  '#378ADD',
  'Indian Ocean':   '#10B981',
  'Atlantic':       '#8B5CF6',
  'Pacific':        '#0B7EC8',
  'Southern Ocean': '#8B5CF6',
  'Mediterranean':  '#6B7280',
};

/* ================================================================
   KPI STAT CARD
   ================================================================ */
function StatCard({
  label, value, unit, sub, accentVar = '--accent-ocean', pulse = false,
}: {
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  accentVar?: string;
  pulse?: boolean;
}) {
  return (
    <div
      className="panel"
      style={{ borderRadius: 10, padding: '18px 20px' }}
    >
      <div className="label-caps" style={{ marginBottom: 10 }}>{label}</div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
        <span
          className={pulse ? 'animate-pulse-glow' : ''}
          style={{
            fontFamily:  'var(--font-mono)',
            fontSize:    34,
            fontWeight:  600,
            lineHeight:  1,
            color:       `var(${accentVar})`,
          }}
        >
          {value}
        </span>
        {unit && (
          <span style={{
            fontFamily:   'var(--font-mono)',
            fontSize:     12,
            color:        'var(--text-dim)',
            marginBottom: 3,
          }}>
            {unit}
          </span>
        )}
      </div>

      {sub && (
        <div style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      10,
          color:         'var(--text-muted)',
          marginTop:     8,
          letterSpacing: '0.06em',
        }}>
          {sub}
        </div>
      )}
    </div>
  );
}

/* ================================================================
   STATUS BADGE
   ================================================================ */
type StatusCfg = { label: string; color: string; bg: string; shadow: string };
const STATUS_CFG: Record<FloatStatus, StatusCfg> = {
  active:  { label: 'ACTIVE',  color: 'var(--accent-bio)',   bg: 'rgba(93,202,165,0.12)',  shadow: 'rgba(93,202,165,0.35)' },
  warning: { label: 'WARNING', color: 'var(--accent-warn)',  bg: 'rgba(239,159,39,0.12)',  shadow: 'rgba(239,159,39,0.35)' },
  error:   { label: 'ERROR',   color: 'var(--accent-alert)', bg: 'rgba(232,89,60,0.12)',   shadow: 'rgba(232,89,60,0.35)'  },
  idle:    { label: 'IDLE',    color: 'var(--text-muted)',   bg: 'rgba(74,109,140,0.10)', shadow: 'transparent'           },
};

function StatusBadge({ status }: { status: FloatStatus }) {
  const c = STATUS_CFG[status];
  return (
    <span style={{
      display:       'inline-flex',
      alignItems:    'center',
      gap:           5,
      padding:       '2px 7px',
      borderRadius:  4,
      background:    c.bg,
      border:        `1px solid ${c.shadow}`,
      fontFamily:    'var(--font-mono)',
      fontSize:      9,
      fontWeight:    500,
      letterSpacing: '0.14em',
      color:         c.color,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: c.color, boxShadow: `0 0 4px ${c.shadow}`, flexShrink: 0 }} />
      {c.label}
    </span>
  );
}

/* ================================================================
   FLEET TABLE ROW
   ================================================================ */
function FloatRow({ f, isGdac }: { f: ArgoFloat; isGdac?: boolean }) {
  const hoursAgo = Math.round((Date.now() - new Date(f.lastSeen).getTime()) / 3_600_000);
  const age      = hoursAgo < 24 ? `${hoursAgo}h ago` : `${Math.floor(hoursAgo / 24)}d ago`;
  const batColor = f.battery > 50 ? 'var(--accent-bio)' : f.battery > 20 ? 'var(--accent-warn)' : 'var(--accent-alert)';
  const batGlow  = f.battery > 50 ? 'rgba(93,202,165,0.5)' : f.battery > 20 ? 'rgba(239,159,39,0.5)' : 'rgba(232,89,60,0.5)';

  return (
    <tr style={{ borderBottom: '1px solid var(--border-ui)' }}>
      <td style={{ padding: '11px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-ocean)', letterSpacing: '0.04em' }}>
            {f.id}
          </span>
          {isGdac && (
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '0.12em',
              color: '#0D9E7E', background: 'rgba(13,158,126,0.10)',
              border: '1px solid rgba(13,158,126,0.30)', borderRadius: 3,
              padding: '1px 5px', textTransform: 'uppercase' as const,
            }}>
              GDAC
            </span>
          )}
        </div>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--text-dim)', marginTop: 2 }}>
          {f.name}
        </div>
      </td>
      <td style={{ padding: '11px 16px' }}>
        <StatusBadge status={f.status} />
      </td>
      <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
        {f.lat.toFixed(2)}°{f.lat >= 0 ? 'N' : 'S'} {Math.abs(f.lon).toFixed(2)}°{f.lon >= 0 ? 'E' : 'W'}
      </td>
      <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
        {f.depth.toLocaleString()} m
      </td>
      <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
        {f.temperature.toFixed(1)} °C
      </td>
      <td style={{ padding: '11px 16px', minWidth: 120 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            flex:         1,
            height:       4,
            background:   '#CDD7E2',
            borderRadius: 2,
            overflow:     'hidden',
          }}>
            <div style={{
              height:       '100%',
              width:        `${f.battery}%`,
              background:   batColor,
              borderRadius: 2,
              transition:   'width 500ms ease',
            }} />
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)', width: 28, textAlign: 'right' }}>
            {f.battery}%
          </span>
        </div>
      </td>
      <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>
        {age}
      </td>
    </tr>
  );
}

/* ================================================================
   PAGE
   ================================================================ */
const Dashboard: NextPage = () => {
  const [floats, setFloats]           = useState<ApiFloat[]>([]);
  const [loading, setLoading]         = useState(true);
  const [gdacFloats, setGdacFloats]   = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('gdac_floats') || '[]');
      setGdacFloats(Array.isArray(stored) ? stored : []);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    fetch('/api/floats')
      .then(r => r.json())
      .then(data => {
        setFloats(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Derived stats from real data
  const total  = floats.length;
  const avgSST = total > 0
    ? (floats.reduce((s, f) => s + f.temp, 0) / total).toFixed(1)
    : '—';

  // Alerts: no status field from backend, so no alerts
  const alerts: ArgoFloat[] = [];

  const stats = { total, active: total, warning: 0, error: 0 };

  // Basin distribution from real region data
  const basinData = Object.entries(
    floats.reduce((acc, f) => {
      const r = f.region || 'Unknown';
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, count]) => ({
    name,
    count,
    color: REGION_COLORS[name] || '#6B7280',
  }));

  // Weekly observations scaled to real float count
  const observationData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return {
      day:      d.toLocaleDateString('en', { weekday: 'short' }),
      profiles: total > 0 ? Math.round(total * (0.75 + Math.sin(i * 0.9) * 0.15)) : 0,
    };
  });

  // Map API floats to ArgoFloat shape for the table
  const tableFloats: ArgoFloat[] = floats.map(f => ({
    id:          f.floatId,
    name:        f.region || f.floatId,
    lat:         f.lat,
    lon:         f.lon,
    status:      'active' as FloatStatus,
    depth:       f.depth,
    temperature: f.temp,
    salinity:    f.salinity,
    pressure:    0,
    oxygen:      0,
    battery:     0,
    lastSeen:    f.date ? f.date + 'T12:00:00Z' : new Date().toISOString(),
    cycleNumber: 0,
    program:     f.program || '',
    country:     '',
  }));

  return (
    <>
      <Head><title>Mission Control — FloatChat ARGO</title></Head>
      <DashboardLayout title="Mission Control">
        <div className="page-panels" style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20, overflowY: 'auto', height: '100%' }}>

          {/* ---- Alert banner ---- */}
          {alerts.length > 0 && (
            <div
              style={{
                display:      'flex',
                alignItems:   'center',
                gap:          14,
                padding:      '12px 18px',
                borderRadius: 8,
                background:   '#FEF2F2',
                border:       '1px solid #FECACA',
              }}
            >
              <svg
                className="animate-pulse-glow"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--accent-alert)"
                strokeWidth={2}
                style={{ width: 18, height: 18, flexShrink: 0 }}
              >
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                <line x1="12" y1="9"  x2="12"   y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>

              <div style={{ flex: 1 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 500, letterSpacing: '0.14em', color: 'var(--accent-alert)' }}>
                  ATTENTION REQUIRED
                </span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)', marginLeft: 14 }}>
                  {alerts.filter(f => f.status === 'error').length} critical · {alerts.filter(f => f.status === 'warning').length} warning — floats require review
                </span>
              </div>

              <button style={{
                fontFamily:    'var(--font-mono)',
                fontSize:      9,
                letterSpacing: '0.14em',
                color:         'var(--accent-alert)',
                background:    'none',
                border:        '1px solid rgba(232,89,60,0.35)',
                borderRadius:  4,
                padding:       '4px 10px',
                cursor:        'pointer',
              }}>
                VIEW ALL →
              </button>
            </div>
          )}

          {/* ---- KPI row ---- */}
          <div className="kpi-grid" style={{
            display:             'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
            gap:                 14,
          }}>
            <StatCard label="Total Floats"   value={loading ? '…' : stats.total}   sub="ARGO fleet deployed"  accentVar="--accent-ocean" />
            <StatCard label="Active"         value={loading ? '…' : stats.active}  sub="Transmitting now"     accentVar="--accent-teal"  pulse />
            <StatCard label="Regions"        value={loading ? '…' : basinData.length} sub="Ocean basins covered" accentVar="--accent-amber" />
            <StatCard label="Observations"   value={loading ? '…' : stats.total}   sub="Total in database"    accentVar="--accent-coral" />
            <StatCard label="Avg SST"        value={loading ? '…' : avgSST} unit={loading ? '' : '°C'} sub="Fleet surface avg" accentVar="--accent-ocean" />
          </div>

          {/* ---- Mid row ---- */}
          <div className="mid-row-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16 }}>

            {/* Observation chart */}
            <div className="panel" style={{ borderRadius: 10, padding: '20px 20px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
                <div>
                  <div className="label-caps">Weekly Observations</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 300, letterSpacing: '0.10em', color: 'var(--text-primary)', marginTop: 4 }}>
                    Profile Cycles · 7-Day Window
                  </div>
                </div>
                <span style={{
                  fontFamily:    'var(--font-mono)',
                  fontSize:      9,
                  letterSpacing: '0.14em',
                  border:        '1px solid var(--border-ui)',
                  borderRadius:  4,
                  padding:       '3px 8px',
                  color:         'var(--accent-ocean)',
                }}>
                  LIVE
                </span>
              </div>
              <div className="chart-scroll-wrap">
              <ResponsiveContainer width="100%" height={150}>
                <AreaChart data={observationData} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                  <defs>
                    <linearGradient id="obsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#378ADD" stopOpacity={0.06} />
                      <stop offset="95%" stopColor="#378ADD" stopOpacity={0}    />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EEF4" />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: '#8FA3B4', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                    axisLine={{ stroke: '#CDD7E2' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#8FA3B4', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background:   '#F2F6FA',
                      border:       '1px solid var(--border-ui)',
                      borderRadius: 6,
                      fontSize:     11,
                      color:        '#0F1923',
                    }}
                    cursor={{ stroke: 'rgba(11,126,200,0.20)' }}
                  />
                  <Area type="monotone" dataKey="profiles" stroke="#378ADD" strokeWidth={2.5} fill="url(#obsGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
              </div>
            </div>

            {/* Basin distribution */}
            <div className="panel" style={{ borderRadius: 10, padding: '20px 18px', display: 'flex', flexDirection: 'column', gap: 0 }}>
              <div className="label-caps" style={{ marginBottom: 14 }}>Float Distribution</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                {basinData.map(b => {
                  const pct = (b.count / stats.total) * 100;
                  return (
                    <div key={b.name}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{b.name}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)' }}>{b.count}</span>
                      </div>
                      <div style={{ height: 4, background: '#E4ECF4', borderRadius: 2, overflow: 'hidden' }}>
                        <div style={{
                          height:       '100%',
                          width:        `${pct}%`,
                          background:   b.color,
                          borderRadius: 2,
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', marginTop: 18, paddingTop: 14 }}>
                <div className="label-caps" style={{ marginBottom: 10 }}>Programs Active</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    { name: 'Euro-Argo',   color: '#378ADD' },
                    { name: 'US Argo',     color: '#10B981' },
                    { name: 'India-Argo',  color: '#F59E0B' },
                    { name: 'JAMSTEC',     color: '#EF4444' },
                    { name: 'Argo Canada', color: '#8B5CF6' },
                  ].map(p => (
                    <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: p.color, flexShrink: 0, display: 'inline-block' }} />
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ---- Fleet table ---- */}
          <div className="panel" style={{ borderRadius: 10, overflow: 'hidden' }}>
            <div style={{
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'space-between',
              padding:        '16px 18px',
              borderBottom:   '1px solid var(--border-subtle)',
            }}>
              <div>
                <div className="label-caps">Active Instruments</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 300, letterSpacing: '0.10em', color: 'var(--text-primary)', marginTop: 4 }}>
                  ARGO Float Fleet Registry
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {(['active', 'warning', 'error'] as FloatStatus[]).map(s => (
                  <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span className={`status-dot ${s}`} />
                    <span className="label-caps">{s}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    {['Float ID / Name', 'Status', 'Position', 'Depth', 'SST', 'Battery', 'Last Seen'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left' }}>
                        <span className="label-caps">{h}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '20px 16px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-dim)' }}>
                        Loading fleet data…
                      </td>
                    </tr>
                  ) : tableFloats.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '20px 16px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                        No float data available
                      </td>
                    </tr>
                  ) : (
                    tableFloats.map(f => <FloatRow key={f.id} f={f} isGdac={gdacFloats.includes(f.id)} />)
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </DashboardLayout>
    </>
  );
};

export default Dashboard;
