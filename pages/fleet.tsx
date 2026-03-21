import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import type { ArgoFloat, FloatStatus } from '@/data/floats';

/* ================================================================
   API FLOAT TYPE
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

function apiToArgoFloat(f: ApiFloat): ArgoFloat {
  return {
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
  };
}

/* ================================================================
   COLUMN DEFINITION
   ================================================================ */
type SortKey = keyof ArgoFloat;
type SortDir = 'asc' | 'desc';

interface ColDef {
  key:      SortKey;
  label:    string;
  minWidth: number;
  align?:   'left' | 'right' | 'center';
}

const COLUMNS: ColDef[] = [
  { key: 'id',          label: 'Float ID',    minWidth: 152 },
  { key: 'name',        label: 'Instrument',  minWidth: 168 },
  { key: 'status',      label: 'Status',      minWidth: 96  },
  { key: 'lat',         label: 'Latitude',    minWidth: 92,  align: 'right' },
  { key: 'lon',         label: 'Longitude',   minWidth: 98,  align: 'right' },
  { key: 'depth',       label: 'Depth',       minWidth: 86,  align: 'right' },
  { key: 'temperature', label: 'SST',         minWidth: 104, align: 'right' },
  { key: 'salinity',    label: 'Salinity',    minWidth: 96,  align: 'right' },
  { key: 'battery',     label: 'Battery',     minWidth: 120 },
  { key: 'lastSeen',    label: 'Last Seen',   minWidth: 116 },
  { key: 'program',     label: 'Program',     minWidth: 108 },
];

/* ================================================================
   HELPERS
   ================================================================ */
const STATUS_CFG: Record<FloatStatus, { color: string; bg: string; shadow: string }> = {
  active:  { color: '#0D9E7E', bg: 'rgba(13,158,126,0.08)',  shadow: 'rgba(13,158,126,0.20)' },
  warning: { color: '#D97706', bg: 'rgba(217,119,6,0.08)',   shadow: 'rgba(217,119,6,0.20)'  },
  error:   { color: '#DC4A2F', bg: 'rgba(220,74,47,0.08)',   shadow: 'rgba(220,74,47,0.20)'  },
  idle:    { color: '#8FA3B4', bg: 'rgba(143,163,180,0.08)', shadow: 'transparent'            },
};

function sstStyle(temp: number): { color: string; bg: string } {
  if (temp < 26)   return { color: '#0B7EC8', bg: 'transparent' };
  if (temp <= 29)  return { color: '#0D9E7E', bg: 'transparent' };
  return               { color: '#DC4A2F', bg: 'transparent' };
}

function relativeTime(iso: string): string {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000);
  if (h < 24)  return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function sortFloats(arr: ArgoFloat[], key: SortKey, dir: SortDir): ArgoFloat[] {
  return [...arr].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    const cmp = typeof av === 'number' && typeof bv === 'number'
      ? av - bv
      : String(av).localeCompare(String(bv));
    return dir === 'asc' ? cmp : -cmp;
  });
}

function exportCSV(rows: ArgoFloat[]) {
  const headers = [
    'Float ID','Name','Status','Lat','Lon','Depth (m)',
    'SST (°C)','Salinity (PSU)','Battery (%)','Last Seen','Program','Country',
  ];
  const lines = rows.map(f => [
    f.id, f.name, f.status, f.lat, f.lon, f.depth,
    f.temperature, f.salinity, f.battery, f.lastSeen, f.program, f.country,
  ].join(','));
  const csv  = [headers.join(','), ...lines].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = 'floatchat_fleet.csv';
  a.click();
  URL.revokeObjectURL(url);
}

/* ================================================================
   COUNT-UP HOOK
   ================================================================ */
function useCountUp(target: number, decimals = 0, duration = 920): string {
  const [val, setVal] = useState('0');
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const start = performance.now();
    const tick  = (now: number) => {
      const t      = Math.min((now - start) / duration, 1);
      const eased  = 1 - Math.pow(1 - t, 3);           // ease-out cubic
      const cur    = eased * target;
      setVal(decimals > 0 ? cur.toFixed(decimals) : Math.round(cur).toString());
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, decimals, duration]);

  return val;
}

/* ================================================================
   FLOAT ID BADGE
   ================================================================ */
function FloatBadge({ float }: { float: ArgoFloat }) {
  const dot = STATUS_CFG[float.status];
  return (
    <div
      style={{
        display:      'inline-flex',
        alignItems:   'center',
        gap:          6,
        padding:      '3px 9px 3px 7px',
        background:   '#F2F6FA',
        border:       '1px solid var(--border-ui)',
        borderRadius: 5,
      }}
    >
      <div
        style={{
          width:        6,
          height:       6,
          borderRadius: '50%',
          background:   dot.color,
          flexShrink:   0,
        }}
      />
      <span
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      10,
          color:         'var(--accent-ocean)',
          letterSpacing: '0.04em',
          whiteSpace:    'nowrap',
        }}
      >
        {float.id}
      </span>
    </div>
  );
}

/* ================================================================
   STATUS BADGE
   ================================================================ */
function StatusBadge({ status }: { status: FloatStatus }) {
  const c = STATUS_CFG[status];
  return (
    <span
      style={{
        display:       'inline-flex',
        alignItems:    'center',
        gap:           5,
        padding:       '2px 7px',
        borderRadius:  4,
        background:    c.bg,
        border:        `1px solid ${c.shadow}`,
        fontFamily:    'var(--font-mono)',
        fontSize:      8,
        fontWeight:    500,
        letterSpacing: '0.16em',
        color:         c.color,
        textTransform: 'uppercase',
      }}
    >
      <span
        style={{
          width:        5,
          height:       5,
          borderRadius: '50%',
          background:   c.color,
          boxShadow:    `0 0 4px ${c.shadow}`,
          flexShrink:   0,
        }}
      />
      {status}
    </span>
  );
}

/* ================================================================
   BATTERY BAR CELL
   ================================================================ */
function BatteryCell({ value }: { value: number }) {
  const color =
    value > 50 ? '#0D9E7E' : value > 20 ? '#D97706' : '#DC4A2F';
  const glow  = 'transparent';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <div
        style={{
          flex:         1,
          height:       4,
          background:   '#CDD7E2',
          borderRadius: 2,
          overflow:     'hidden',
          minWidth:     50,
        }}
      >
        <div
          style={{
            height:       '100%',
            width:        `${value}%`,
            background:   color,
            boxShadow:    `0 0 5px ${glow}`,
            borderRadius: 2,
          }}
        />
      </div>
      <span
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      10,
          color:         'var(--text-dim)',
          letterSpacing: '0.04em',
          width:         28,
          textAlign:     'right',
          flexShrink:    0,
        }}
      >
        {value}%
      </span>
    </div>
  );
}

/* ================================================================
   SORT ICON
   ================================================================ */
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  const color = active ? 'var(--accent-bio)' : 'rgba(74,109,140,0.45)';
  return (
    <svg
      viewBox="0 0 8 12"
      fill="none"
      style={{ width: 7, height: 11, marginLeft: 5, flexShrink: 0 }}
    >
      <polyline
        points="1,5 4,2 7,5"
        stroke={active && dir === 'asc' ? 'var(--accent-bio)' : color}
        strokeWidth={1.5}
      />
      <polyline
        points="1,7 4,10 7,7"
        stroke={active && dir === 'desc' ? 'var(--accent-bio)' : color}
        strokeWidth={1.5}
      />
    </svg>
  );
}

/* ================================================================
   KPI CARD  (bottom bar)
   ================================================================ */
function KPICard({
  label,
  target,
  decimals,
  unit,
  color,
  sub,
}: {
  label:    string;
  target:   number;
  decimals?: number;
  unit?:    string;
  color:    string;
  sub?:     string;
}) {
  const display = useCountUp(target, decimals ?? 0, 1000);

  return (
    <div
      className="panel corner-bracket"
      style={{
        flex:         1,
        borderRadius: 9,
        padding:      '14px 18px',
        position:     'relative',
        overflow:     'hidden',
      }}
    >
      {/* Radial bleed */}
      <div
        style={{
          position:      'absolute',
          top:           0,
          right:         0,
          width:         70,
          height:        70,
          background:    `radial-gradient(circle at top right, ${color}, transparent 70%)`,
          opacity:       0.07,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      7,
          letterSpacing: '0.20em',
          color:         'var(--text-dim)',
          textTransform: 'uppercase',
          marginBottom:  8,
        }}
      >
        {label}
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5 }}>
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      32,
            fontWeight:    400,
            lineHeight:    1,
            color,
            textShadow:    `0 0 20px ${color}66`,
            letterSpacing: '0.04em',
          }}
        >
          {display}
        </span>
        {unit && (
          <span
            style={{
              fontFamily:  'var(--font-mono)',
              fontSize:    11,
              color:       'var(--text-dim)',
              marginBottom: 3,
            }}
          >
            {unit}
          </span>
        )}
      </div>

      {sub && (
        <div
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      9,
            color:         'var(--text-muted)',
            marginTop:     6,
            letterSpacing: '0.06em',
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}

/* ================================================================
   PAGE
   ================================================================ */
const FleetPage: NextPage = () => {
  const [query,    setQuery]    = useState('');
  const [sortKey,  setSortKey]  = useState<SortKey>('id');
  const [sortDir,  setSortDir]  = useState<SortDir>('asc');
  const [allFloats, setAllFloats] = useState<ArgoFloat[]>([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    fetch('/api/floats')
      .then(r => r.json())
      .then(data => {
        setAllFloats(Array.isArray(data) ? data.map(apiToArgoFloat) : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const globalStats = useMemo(() => {
    const active  = allFloats.filter(f => f.status === 'active').length;
    const warning = allFloats.filter(f => f.status === 'warning').length;
    const error   = allFloats.filter(f => f.status === 'error').length;
    return { total: allFloats.length, active, warning, error };
  }, [allFloats]);

  // ── Filter ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allFloats;
    return allFloats.filter(f =>
      f.id.toLowerCase().includes(q)          ||
      f.name.toLowerCase().includes(q)        ||
      f.status.toLowerCase().includes(q)      ||
      f.program.toLowerCase().includes(q)     ||
      f.lat.toFixed(2).includes(q)            ||
      f.lon.toFixed(2).includes(q),
    );
  }, [query, allFloats]);

  // ── Sort ───────────────────────────────────────────────────────
  const rows = useMemo(
    () => sortFloats(filtered, sortKey, sortDir),
    [filtered, sortKey, sortDir],
  );

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const avgSST = allFloats.length > 0
    ? parseFloat((allFloats.reduce((s, f) => s + f.temperature, 0) / allFloats.length).toFixed(1))
    : 0;
  const avgSal = allFloats.length > 0
    ? parseFloat((allFloats.reduce((s, f) => s + f.salinity, 0) / allFloats.length).toFixed(2))
    : 0;

  return (
    <>
      <Head>
        <title>Float Data — FloatChat ARGO</title>
      </Head>

      <DashboardLayout title="Float Data">
        <div
          className="page-panels"
          style={{
            height:        '100%',
            display:       'flex',
            flexDirection: 'column',
            padding:       '20px 24px 24px',
            gap:           14,
          }}
        >
          {/* ── Title ── */}
          <div style={{ flexShrink: 0 }}>
            <h1
              style={{
                fontFamily:    'var(--font-display)',
                fontSize:      14,
                fontWeight:    300,
                letterSpacing: '0.18em',
                color:         'var(--text-primary)',
                margin:        0,
                textTransform: 'uppercase',
              }}
            >
              Float Data Table
            </h1>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize:   12,
                color:      'var(--text-muted)',
                margin:     '5px 0 0',
                fontWeight: 300,
              }}
            >
              ARGO fleet registry · sortable &amp; searchable · {allFloats.length} instruments
            </p>
          </div>

          {/* ── Toolbar ── */}
          <div
            style={{
              display:     'flex',
              alignItems:  'center',
              gap:         12,
              flexShrink:  0,
              flexWrap:    'wrap',
            }}
          >
            {/* Search */}
            <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 380 }}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--text-dim)"
                strokeWidth={1.5}
                style={{
                  position:      'absolute',
                  left:          11,
                  top:           '50%',
                  transform:     'translateY(-50%)',
                  width:         14,
                  height:        14,
                  pointerEvents: 'none',
                }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="float-search"
                placeholder="Search Float Data..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                style={{
                  width:         '100%',
                  paddingLeft:   32,
                  paddingRight:  12,
                  paddingTop:    8,
                  paddingBottom: 8,
                  background:    'var(--bg-input)',
                  border:        '1px solid var(--border-ui)',
                  borderRadius:  6,
                  color:         'var(--text-body)',
                  fontFamily:    'var(--font-body)',
                  fontSize:      12,
                  transition:    'border-color 150ms, box-shadow 150ms',
                }}
              />
            </div>

            {/* Result count */}
            <span
              style={{
                fontFamily:    'var(--font-mono)',
                fontSize:      9,
                letterSpacing: '0.10em',
                color:         'var(--text-dim)',
                whiteSpace:    'nowrap',
              }}
            >
              {rows.length} / {allFloats.length} records
            </span>

            {/* Spacer */}
            <div style={{ flex: 1 }} />

            {/* Status filter chips */}
            {(['active', 'warning', 'error', 'idle'] as FloatStatus[]).map(s => {
              const n = allFloats.filter(f => f.status === s).length;
              const c = STATUS_CFG[s];
              return (
                <div
                  key={s}
                  style={{
                    display:       'flex',
                    alignItems:    'center',
                    gap:           5,
                    padding:       '4px 9px',
                    background:    c.bg,
                    border:        `1px solid ${c.shadow}`,
                    borderRadius:  4,
                  }}
                >
                  <span
                    style={{
                      width:        5,
                      height:       5,
                      borderRadius: '50%',
                      background:   c.color,
                      boxShadow:    `0 0 4px ${c.shadow}`,
                    }}
                  />
                  <span
                    style={{
                      fontFamily:    'var(--font-mono)',
                      fontSize:      8,
                      letterSpacing: '0.14em',
                      color:         c.color,
                      textTransform: 'uppercase',
                    }}
                  >
                    {n} {s}
                  </span>
                </div>
              );
            })}

            {/* Export CSV */}
            <button
              onClick={() => exportCSV(rows)}
              style={{
                fontFamily:    'var(--font-mono)',
                fontSize:      9,
                letterSpacing: '0.12em',
                color:         'var(--accent-ocean)',
                background:    'rgba(11,126,200,0.04)',
                border:        '1px solid rgba(11,126,200,0.25)',
                borderRadius:  6,
                padding:       '7px 14px',
                cursor:        'pointer',
                display:       'flex',
                alignItems:    'center',
                gap:           7,
                transition:    'all 140ms',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background  = 'rgba(11,126,200,0.08)';
                e.currentTarget.style.borderColor = 'rgba(11,126,200,0.40)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background  = 'rgba(11,126,200,0.04)';
                e.currentTarget.style.borderColor = 'rgba(11,126,200,0.25)';
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 13, height: 13 }}>
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="7,10 12,15 17,10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              EXPORT CSV
            </button>
          </div>

          {/* ── Table ── */}
          <div
            className="panel"
            style={{
              flex:         1,
              minHeight:    0,
              borderRadius: 10,
              overflow:     'hidden',
              display:      'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ flex: 1, overflowX: 'auto', overflowY: 'auto' }}>
              <table
                style={{
                  width:           '100%',
                  borderCollapse:  'collapse',
                  minWidth:        1200,
                }}
              >
                {/* ── Header ── */}
                <thead>
                  <tr
                    style={{
                      background:  '#EDF1F7',
                      position:    'sticky',
                      top:         0,
                      zIndex:      10,
                      borderBottom: '1px solid var(--border-ui)',
                    }}
                  >
                    {COLUMNS.map(col => (
                      <th
                        key={col.key}
                        className="sort-th"
                        onClick={() => handleSort(col.key)}
                        style={{
                          padding:       '11px 14px',
                          textAlign:     col.align ?? 'left',
                          minWidth:      col.minWidth,
                          borderBottom:  '1px solid var(--bg-panel)',
                        }}
                      >
                        <div
                          style={{
                            display:     'inline-flex',
                            alignItems:  'center',
                            gap:         0,
                            fontFamily:  'var(--font-display)',
                            fontSize:    10,
                            fontWeight:  300,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            color:       sortKey === col.key ? 'var(--accent-glow)' : 'var(--text-muted)',
                          }}
                        >
                          {col.label}
                          <SortIcon active={sortKey === col.key} dir={sortDir} />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* ── Body ── */}
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td
                        colSpan={COLUMNS.length}
                        style={{
                          padding:    '40px 20px',
                          textAlign:  'center',
                          fontFamily: 'var(--font-mono)',
                          fontSize:   11,
                          color:      'var(--text-dim)',
                          letterSpacing: '0.10em',
                        }}
                      >
                        NO RESULTS MATCHING "{query}"
                      </td>
                    </tr>
                  )}

                  {rows.map((f, idx) => {
                    const sst    = sstStyle(f.temperature);
                    const rowBg  = idx % 2 === 0 ? '#F2F6FA' : 'var(--bg-row-alt)';
                    const latDir = f.lat >= 0 ? 'N' : 'S';
                    const lonDir = f.lon >= 0 ? 'E' : 'W';

                    return (
                      <tr
                        key={f.id}
                        className="data-row"
                      >
                        {/* Float ID */}
                        <td style={{ padding: '9px 14px', background: rowBg }}>
                          <FloatBadge float={f} />
                        </td>

                        {/* Name */}
                        <td
                          style={{
                            padding:    '9px 14px',
                            background: rowBg,
                            fontFamily: 'var(--font-body)',
                            fontSize:   12,
                            color:      'var(--text-muted)',
                            fontWeight: 400,
                          }}
                        >
                          {f.name}
                        </td>

                        {/* Status */}
                        <td style={{ padding: '9px 14px', background: rowBg }}>
                          <StatusBadge status={f.status} />
                        </td>

                        {/* Lat */}
                        <td
                          style={{
                            padding:       '9px 14px',
                            background:    rowBg,
                            textAlign:     'right',
                            fontFamily:    'var(--font-mono)',
                            fontSize:      10,
                            color:         'var(--text-muted)',
                            letterSpacing: '0.03em',
                          }}
                        >
                          {Math.abs(f.lat).toFixed(3)}° {latDir}
                        </td>

                        {/* Lon */}
                        <td
                          style={{
                            padding:       '9px 14px',
                            background:    rowBg,
                            textAlign:     'right',
                            fontFamily:    'var(--font-mono)',
                            fontSize:      10,
                            color:         'var(--text-muted)',
                            letterSpacing: '0.03em',
                          }}
                        >
                          {Math.abs(f.lon).toFixed(3)}° {lonDir}
                        </td>

                        {/* Depth */}
                        <td
                          style={{
                            padding:       '9px 14px',
                            background:    rowBg,
                            textAlign:     'right',
                            fontFamily:    'var(--font-mono)',
                            fontSize:      11,
                            color:         'var(--accent-depth)',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {f.depth.toLocaleString()} m
                        </td>

                        {/* SST — color coded */}
                        <td
                          style={{
                            padding:       '9px 14px',
                            background:    sst.bg,
                            textAlign:     'right',
                          }}
                        >
                          <span
                            style={{
                              fontFamily:    'var(--font-mono)',
                              fontSize:      11,
                              fontWeight:    500,
                              color:         sst.color,
                              textShadow:    `0 0 8px ${sst.color}66`,
                              letterSpacing: '0.04em',
                            }}
                          >
                            {f.temperature.toFixed(1)} °C
                          </span>
                        </td>

                        {/* Salinity */}
                        <td
                          style={{
                            padding:       '9px 14px',
                            background:    rowBg,
                            textAlign:     'right',
                            fontFamily:    'var(--font-mono)',
                            fontSize:      11,
                            color:         'var(--accent-depth)',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {f.salinity.toFixed(2)} PSU
                        </td>

                        {/* Battery */}
                        <td style={{ padding: '9px 14px', background: rowBg, minWidth: 130 }}>
                          <BatteryCell value={f.battery} />
                        </td>

                        {/* Last Seen */}
                        <td
                          style={{
                            padding:       '9px 14px',
                            background:    rowBg,
                            fontFamily:    'var(--font-mono)',
                            fontSize:      10,
                            color:         'var(--text-dim)',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {relativeTime(f.lastSeen)}
                        </td>

                        {/* Program */}
                        <td
                          style={{
                            padding:    '9px 14px',
                            background: rowBg,
                            fontFamily: 'var(--font-body)',
                            fontSize:   11,
                            color:      'var(--text-muted)',
                          }}
                        >
                          {f.program}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table footer */}
            <div
              style={{
                padding:       '8px 14px',
                borderTop:     '1px solid var(--bg-surface)',
                display:       'flex',
                alignItems:    'center',
                justifyContent: 'space-between',
                flexShrink:    0,
              }}
            >
              <span
                style={{
                  fontFamily:    'var(--font-mono)',
                  fontSize:      8,
                  letterSpacing: '0.12em',
                  color:         'var(--text-dim)',
                }}
              >
                Showing {rows.length} of {allFloats.length} floats
                {query && ` · filtered by "${query}"`}
              </span>
              <span
                style={{
                  fontFamily:    'var(--font-mono)',
                  fontSize:      8,
                  letterSpacing: '0.10em',
                  color:         'var(--text-dim)',
                }}
              >
                Sort: {String(sortKey).toUpperCase()} {sortDir === 'asc' ? '↑' : '↓'}
              </span>
            </div>
          </div>

          {/* ── KPI bar ── */}
          <div style={{ display: 'flex', gap: 12, flexShrink: 0 }}>
            <KPICard
              label="Active Floats"
              target={globalStats.active}
              color="#5DCAA5"
              sub={`of ${allFloats.length} total`}
            />
            <KPICard
              label="Total Records"
              target={allFloats.length}
              color="#378ADD"
              sub="instruments in fleet"
            />
            <KPICard
              label="Avg SST"
              target={avgSST}
              decimals={1}
              unit="°C"
              color="#378ADD"
              sub="fleet surface average"
            />
            <KPICard
              label="Avg Salinity"
              target={avgSal}
              decimals={2}
              unit="PSU"
              color="#AFA9EC"
              sub="fleet surface average"
            />
          </div>

        </div>
      </DashboardLayout>
    </>
  );
};

export default FleetPage;
