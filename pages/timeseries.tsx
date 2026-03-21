import React, { useState, useEffect, useMemo } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import type { TimeSeriesPoint } from '@/data/floats';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Brush,
  ResponsiveContainer,
} from 'recharts';

/* ================================================================
   TYPES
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

/* ================================================================
   CONSTANTS
   ================================================================ */
const TEMP_COLOR = '#0B7EC8';
const SAL_COLOR  = '#5B5FD6';
const WARN_COLOR = '#D97706';

/* ================================================================
   DATE FORMATTER
   ================================================================ */
function fmtDate(iso: string) {
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/* ================================================================
   CUSTOM TOOLTIP
   ================================================================ */
interface TooltipContent {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: string | number; value?: number | string }>;
  label?: string;
}

function TSTooltip({ active, payload, label }: TooltipContent) {
  if (!active || !payload?.length || !label) return null;

  const temp    = Number(payload.find(p => p.dataKey === 'temperature')?.value ?? NaN);
  const sal     = Number(payload.find(p => p.dataKey === 'salinity')?.value    ?? NaN);
  const isSpike = payload.some(p => {
    const raw = (p as unknown as { payload?: TimeSeriesPoint }).payload;
    return raw?.anomaly === true;
  });

  return (
    <div style={{ background: 'var(--bg-surface)', border: `1px solid ${isSpike ? `${WARN_COLOR}55` : 'var(--border-mid)'}`, borderRadius: 7, padding: '11px 15px', minWidth: 190 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 9, marginBottom: 9, borderBottom: '1px solid var(--border-ui)' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-primary)', letterSpacing: '0.06em' }}>
          {fmtDate(label)}
        </span>
        {isSpike && (
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 7, fontWeight: 300, letterSpacing: '0.18em', color: WARN_COLOR, textShadow: `0 0 8px ${WARN_COLOR}88`, border: `1px solid ${WARN_COLOR}44`, borderRadius: 3, padding: '2px 5px' }}>
            ANOMALY
          </span>
        )}
      </div>
      {!isNaN(temp) && <TooltipRow color={TEMP_COLOR} label="SST" value={`${temp.toFixed(2)} °C`} dashed={false} />}
      {!isNaN(sal)  && <div style={{ marginTop: 7 }}><TooltipRow color={SAL_COLOR} label="SALINITY" value={`${sal.toFixed(3)} PSU`} dashed /></div>}
    </div>
  );
}

function TooltipRow({ color, label, value, dashed }: { color: string; label: string; value: string; dashed: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <svg width={14} height={10} style={{ flexShrink: 0 }}>
        <line x1={0} y1={5} x2={14} y2={5} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '4 2' : undefined} />
      </svg>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '0.14em', color: 'var(--text-dim)' }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color, marginLeft: 'auto', letterSpacing: '0.04em' }}>{value}</span>
    </div>
  );
}

/* ================================================================
   ANOMALY REFERENCE LINE LABEL
   ================================================================ */
interface AnomalyLabelProps {
  viewBox?: { x: number; y: number; height: number; width: number };
  delta: number;
}

function AnomalyLabel({ viewBox, delta }: AnomalyLabelProps) {
  if (!viewBox) return null;
  const { x, y } = viewBox;
  const sign  = delta > 0 ? '+' : '';
  const label = `${sign}${delta.toFixed(1)}°C`;

  return (
    <g pointerEvents="none">
      <rect x={x - 26} y={y + 6} width={52} height={30} rx={4} fill="rgba(239,159,39,0.10)" stroke="rgba(239,159,39,0.28)" strokeWidth={1} />
      <text x={x} y={y + 19} textAnchor="middle" fontFamily="Orbitron, sans-serif" fontSize={7} fontWeight={300} fill={WARN_COLOR} style={{ letterSpacing: '0.18em' }}>ANOMALY</text>
      <text x={x} y={y + 30} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={8} fill={`${WARN_COLOR}cc`} style={{ letterSpacing: '0.06em' }}>{label}</text>
    </g>
  );
}

/* ================================================================
   STAT CHIP
   ================================================================ */
function StatChip({ label, value, unit, color, alert }: { label: string; value: string | number; unit?: string; color: string; alert?: boolean }) {
  return (
    <div className="panel" style={{ flex: 1, borderRadius: 8, padding: '12px 16px' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 7, letterSpacing: '0.18em', color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 8 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4 }}>
        <span className={alert ? 'animate-pulse-glow' : ''} style={{ fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 500, lineHeight: 1, color, letterSpacing: '0.02em' }}>{value}</span>
        {unit && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)', marginBottom: 2 }}>{unit}</span>}
      </div>
    </div>
  );
}

/* ================================================================
   FLOAT DROPDOWN
   ================================================================ */
function FloatDropdown({ value, onChange, floats }: { value: string; onChange: (id: string) => void; floats: ApiFloat[] }) {
  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{ background: 'var(--bg-input)', border: '1px solid var(--border-ui)', borderRadius: 6, color: 'var(--text-body)', fontFamily: 'var(--font-body)', fontSize: 13, padding: '7px 32px 7px 12px', cursor: 'pointer', outline: 'none', appearance: 'none', transition: 'border-color 150ms' }}
        onFocus={e => { e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
        onBlur={e  => { e.currentTarget.style.borderColor = 'var(--border-ui)'; }}
      >
        {floats.map(f => (
          <option key={f.floatId} value={f.floatId}>{f.floatId}</option>
        ))}
      </select>
      <svg viewBox="0 0 10 6" fill="none" stroke="var(--accent-ocean)" strokeWidth={1.5} style={{ position: 'absolute', right: 10, width: 10, height: 6, pointerEvents: 'none' }}>
        <polyline points="1,1 5,5 9,1" />
      </svg>
    </div>
  );
}

/* ================================================================
   LEGEND
   ================================================================ */
function ChartLegend() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <svg width={22} height={12}>
          <defs>
            <linearGradient id="lgTemp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor={TEMP_COLOR} stopOpacity={0.30} />
              <stop offset="100%" stopColor={TEMP_COLOR} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <rect x={0} y={4} width={22} height={8} fill="url(#lgTemp)" />
          <line x1={0} y1={4} x2={22} y2={4} stroke={TEMP_COLOR} strokeWidth={2} />
        </svg>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>Temperature</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <svg width={22} height={12}>
          <line x1={0} y1={6} x2={22} y2={6} stroke={SAL_COLOR} strokeWidth={2} strokeDasharray="5 3" />
        </svg>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>Salinity</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <svg width={12} height={12}>
          <line x1={6} y1={0} x2={6} y2={12} stroke={WARN_COLOR} strokeWidth={1.5} strokeDasharray="3 2" />
        </svg>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>Anomaly</span>
      </div>
    </div>
  );
}

/* ================================================================
   PAGE
   ================================================================ */
const TimeSeriesPage: NextPage = () => {
  const [floats, setFloats]         = useState<ApiFloat[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [data, setData]             = useState<TimeSeriesPoint[]>([]);
  const [loadingFloats, setLoadingFloats] = useState(true);
  const [loadingData, setLoadingData]     = useState(false);

  // Fetch float list on mount
  useEffect(() => {
    fetch('/api/floats')
      .then(r => r.json())
      .then(list => {
        const arr: ApiFloat[] = Array.isArray(list) ? list : [];
        setFloats(arr);
        if (arr.length > 0) setSelectedId(arr[0].floatId);
        setLoadingFloats(false);
      })
      .catch(() => setLoadingFloats(false));
  }, []);

  // Fetch time series when float changes
  useEffect(() => {
    if (!selectedId) return;
    setLoadingData(true);
    setData([]);
    fetch(`/api/timeseries?id=${encodeURIComponent(selectedId)}`)
      .then(r => r.json())
      .then(result => {
        const series = result.series || [];
        setData(series.map((s: { date: string; temp_surface: number; salinity_surface: number }) => ({
          time:        s.date,
          temperature: s.temp_surface,
          salinity:    s.salinity_surface,
          oxygen:      0,
          depth:       0,
          anomaly:     false,
        })));
        setLoadingData(false);
      })
      .catch(() => setLoadingData(false));
  }, [selectedId]);

  // Derived stats
  const stats = useMemo(() => {
    if (data.length === 0) return { avgTemp: '—', maxTemp: '—', avgSal: '—', anomalies: [] as TimeSeriesPoint[] };
    const temps     = data.map(d => d.temperature);
    const sals      = data.map(d => d.salinity);
    const anomalies = data.filter(d => d.anomaly);
    return {
      avgTemp:   (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1),
      maxTemp:   Math.max(...temps).toFixed(1),
      avgSal:    (sals.reduce((a, b) => a + b, 0) / sals.length).toFixed(3),
      anomalies,
    };
  }, [data]);

  // Derive date range label from data
  const dateRange = useMemo(() => {
    if (data.length === 0) return '';
    const first = fmtDate(data[0].time);
    const last  = fmtDate(data[data.length - 1].time);
    return first === last ? first : `${first} – ${last}`;
  }, [data]);

  const anomalyPoints = data.filter(d => d.anomaly);

  // Temp Y domain — auto from data with padding
  const tempDomain = useMemo(() => {
    if (data.length === 0) return [26, 33] as [number, number];
    const temps = data.map(d => d.temperature);
    const lo = Math.floor(Math.min(...temps)) - 1;
    const hi = Math.ceil(Math.max(...temps))  + 1;
    return [lo, hi] as [number, number];
  }, [data]);

  // Sal Y domain — auto from data with padding
  const salDomain = useMemo(() => {
    if (data.length === 0) return [34.6, 35.6] as [number, number];
    const sals = data.map(d => d.salinity);
    const lo = Math.floor(Math.min(...sals) * 10) / 10 - 0.1;
    const hi = Math.ceil(Math.max(...sals)  * 10) / 10 + 0.1;
    return [lo, hi] as [number, number];
  }, [data]);

  return (
    <>
      <Head><title>Time Series — FloatChat ARGO</title></Head>

      <DashboardLayout title="Time Series">
        <div
          className="page-panels"
          style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px 24px 24px', gap: 14 }}
        >
          {/* ── Title row + float selector ── */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexShrink: 0, gap: 16 }}>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 300, letterSpacing: '0.18em', color: 'var(--text-primary)', margin: 0, textTransform: 'uppercase' }}>
                Time Series
              </h1>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)', margin: '5px 0 0', fontWeight: 300 }}>
                Surface record · SST &amp; Salinity
                {dateRange && ` · ${dateRange}`}
                {data.length > 0 && ` · ${data.length} observations`}
              </p>
            </div>
            {!loadingFloats && floats.length > 0 && (
              <FloatDropdown value={selectedId} onChange={setSelectedId} floats={floats} />
            )}
          </div>

          {/* ── Stat chips ── */}
          <div style={{ display: 'flex', gap: 12, flexShrink: 0 }}>
            <StatChip label="Avg SST"           value={stats.avgTemp}           unit="°C"  color={TEMP_COLOR} />
            <StatChip label="Max SST"           value={stats.maxTemp}           unit="°C"  color="#85B7EB" />
            <StatChip label="Avg Salinity"      value={stats.avgSal}            unit="PSU" color={SAL_COLOR} />
            <StatChip label="Anomalies Detected" value={stats.anomalies.length}             color={WARN_COLOR} alert={stats.anomalies.length > 0} />
          </div>

          {/* ── Chart panel ── */}
          <div className="panel" style={{ flex: 1, minHeight: 0, borderRadius: 10, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px 10px', borderBottom: '1px solid var(--bg-surface)', flexShrink: 0 }}>
              <div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '0.18em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Surface Measurements
                </span>
                {data.length > 0 && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '0.10em', color: 'var(--text-dim)', marginLeft: 14 }}>
                    {data.length} observations
                  </span>
                )}
              </div>
              <ChartLegend />
            </div>

            <div className="chart-scroll-wrap" style={{ flex: 1, minHeight: 0, padding: '12px 16px 4px 0' }}>
              {loadingData || loadingFloats ? (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-dim)' }}>
                  Loading time series…
                </div>
              ) : data.length === 0 ? (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                  No time series data available for this float
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data} margin={{ top: 8, right: 72, bottom: 8, left: 16 }}>
                    <defs>
                      <linearGradient id="tsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={TEMP_COLOR} stopOpacity={0.22} />
                        <stop offset="85%" stopColor={TEMP_COLOR} stopOpacity={0.03} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EEF4" />

                    <XAxis
                      dataKey="time"
                      interval={Math.max(0, Math.floor(data.length / 8) - 1)}
                      tickFormatter={fmtDate}
                      tick={{ fill: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', fontSize: 9 }}
                      axisLine={{ stroke: '#CDD7E2' }}
                      tickLine={false}
                    />

                    <YAxis
                      yAxisId="temp" orientation="left"
                      domain={tempDomain}
                      tickFormatter={v => `${v}°`}
                      tick={{ fill: TEMP_COLOR, fontFamily: 'JetBrains Mono, monospace', fontSize: 9, opacity: 0.80 }}
                      axisLine={{ stroke: `${TEMP_COLOR}30` }} tickLine={false} width={36}
                      label={{ value: '°C', position: 'insideTopLeft', offset: 6, style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 9, fill: `${TEMP_COLOR}70`, letterSpacing: '0.08em' } }}
                    />

                    <YAxis
                      yAxisId="sal" orientation="right"
                      domain={salDomain}
                      tickFormatter={v => v.toFixed(1)}
                      tick={{ fill: SAL_COLOR, fontFamily: 'JetBrains Mono, monospace', fontSize: 9, opacity: 0.80 }}
                      axisLine={{ stroke: `${SAL_COLOR}30` }} tickLine={false} width={42}
                      label={{ value: 'PSU', position: 'insideTopRight', offset: 6, style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 9, fill: `${SAL_COLOR}70`, letterSpacing: '0.08em' } }}
                    />

                    {anomalyPoints.map((pt, idx) => {
                      const delta = idx === 0 ? 1.5 : -1.5;
                      return (
                        <ReferenceLine
                          key={pt.time}
                          yAxisId="temp"
                          x={pt.time}
                          stroke={`${WARN_COLOR}70`}
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                          label={(props: unknown) => (
                            <AnomalyLabel viewBox={(props as { viewBox?: AnomalyLabelProps['viewBox'] }).viewBox} delta={delta} />
                          )}
                        />
                      );
                    })}

                    <Area  yAxisId="temp" dataKey="temperature" type="monotone" stroke={TEMP_COLOR} strokeWidth={2} fill="url(#tsAreaGrad)" dot={false} activeDot={{ r: 4, fill: TEMP_COLOR, stroke: `${TEMP_COLOR}55`, strokeWidth: 7 }} isAnimationActive />
                    <Line  yAxisId="sal"  dataKey="salinity"    type="monotone" stroke={SAL_COLOR}  strokeWidth={1.5} strokeDasharray="6 3" dot={false} activeDot={{ r: 3, fill: SAL_COLOR, stroke: `${SAL_COLOR}55`, strokeWidth: 6 }} isAnimationActive />

                    <Tooltip
                      content={<TSTooltip />}
                      cursor={{ stroke: 'rgba(93,202,165,0.20)', strokeWidth: 1, strokeDasharray: '4 3' }}
                    />

                    <Brush
                      dataKey="time"
                      height={30}
                      stroke="rgba(93,202,165,0.25)"
                      fill="rgba(240,244,248,0.80)"
                      travellerWidth={8}
                      tickFormatter={fmtDate}
                      startIndex={0}
                      endIndex={data.length - 1}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </DashboardLayout>
    </>
  );
};

export default TimeSeriesPage;
