import React, { useState, useMemo } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import {
  ARGO_FLOATS,
  generateProfile,
  type ArgoFloat,
  type ProfilePoint,
} from '@/data/floats';
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';

/** Recharts v3 injects these into the content component via cloneElement */
interface TooltipContent {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: string | number; value?: number | string }>;
  label?: number | string;
}

/* ================================================================
   CONSTANTS
   ================================================================ */
const TEMP_COLOR = '#E8593C';   // coral-red for temperature
const SAL_COLOR  = '#7C3AED';   // purple for salinity

/* ================================================================
   CUSTOM CROSSHAIR TOOLTIP
   ================================================================ */
function ProfileTooltip({ active, payload, label }: TooltipContent) {
  if (!active || !payload?.length) return null;

  const depth = Number(label);
  const temp  = Number(payload.find(p => p.dataKey === 'temperature')?.value ?? NaN);
  const sal   = Number(payload.find(p => p.dataKey === 'salinity')?.value   ?? NaN);

  return (
    <div
      style={{
        background:   'var(--bg-surface)',
        border:       '1px solid var(--border-mid)',
        borderRadius: 7,
        padding:      '11px 15px',
        minWidth:     170,
      }}
    >
      {/* Depth header */}
      <div
        style={{
          display:       'flex',
          alignItems:    'center',
          gap:           8,
          paddingBottom: 9,
          marginBottom:  9,
          borderBottom:  '1px solid var(--border-ui)',
        }}
      >
        <svg width={3} height={16}>
          <rect x={0} y={0} width={3} height={16} rx={1.5} fill="var(--accent-bio)" />
        </svg>
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      8,
            letterSpacing: '0.16em',
            color:         'var(--text-dim)',
          }}
        >
          DEPTH
        </span>
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      15,
            fontWeight:    500,
            color:         'var(--text-primary)',
            marginLeft:    'auto',
            letterSpacing: '0.04em',
          }}
        >
          {depth} m
        </span>
      </div>

      {/* Temperature */}
      {!isNaN(temp) && (
        <TooltipRow
          color={TEMP_COLOR}
          label="TEMP"
          value={`${temp.toFixed(2)} °C`}
          dashed={false}
        />
      )}

      {/* Salinity */}
      {!isNaN(sal) && (
        <div style={{ marginTop: 7 }}>
          <TooltipRow
            color={SAL_COLOR}
            label="SALINITY"
            value={`${sal.toFixed(3)} PSU`}
            dashed
          />
        </div>
      )}
    </div>
  );
}

function TooltipRow({
  color,
  label,
  value,
  dashed,
}: {
  color: string;
  label: string;
  value: string;
  dashed: boolean;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <svg width={14} height={10} style={{ flexShrink: 0 }}>
        <line
          x1={0} y1={5} x2={14} y2={5}
          stroke={color}
          strokeWidth={2}
          strokeDasharray={dashed ? '4 2' : undefined}
        />
      </svg>
      <span
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      8,
          letterSpacing: '0.14em',
          color:         'var(--text-dim)',
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      12,
          color,
          marginLeft:    'auto',
          letterSpacing: '0.04em',
        }}
      >
        {value}
      </span>
    </div>
  );
}

/* ================================================================
   DEPTH ZONE SVG LABELS  (injected via ReferenceArea label prop)
   ================================================================ */
interface ZoneViewBox { x: number; y: number; width: number; height: number }

function ZoneLabel({
  viewBox,
  name,
  sub,
  color,
}: {
  viewBox?: ZoneViewBox;
  name: string;
  sub: string;
  color: string;
}) {
  if (!viewBox) return null;
  const { x, y, width } = viewBox;

  return (
    <g pointerEvents="none">
      <text
        x={x + width - 10}
        y={y + 18}
        textAnchor="end"
        fontFamily="Orbitron, sans-serif"
        fontSize={9}
        fontWeight={500}
        fill={color}
        style={{ letterSpacing: '0.20em' }}
      >
        {name}
      </text>
      <text
        x={x + width - 10}
        y={y + 30}
        textAnchor="end"
        fontFamily="DM Sans, sans-serif"
        fontSize={8}
        fill="#8FA3B4"
        style={{ letterSpacing: '0.04em' }}
      >
        {sub}
      </text>
    </g>
  );
}

/* ================================================================
   FLOAT LIST ITEM
   ================================================================ */
const STATUS_COLOR: Record<string, string> = {
  active:  '#0D9E7E',
  warning: '#D97706',
  error:   '#DC4A2F',
  idle:    '#8FA3B4',
};

function FloatListItem({
  float,
  active,
  onClick,
}: {
  float: ArgoFloat;
  active: boolean;
  onClick: () => void;
}) {
  const dotColor  = STATUS_COLOR[float.status] ?? '#4A6D8C';
  const tempColor =
    float.temperature < 5  ? '#378ADD'
    : float.temperature < 15 ? '#10B981'
    : float.temperature < 25 ? '#F59E0B'
    : '#E8593C';

  return (
    <button
      onClick={onClick}
      style={{
        width:         '100%',
        display:       'flex',
        flexDirection: 'column',
        gap:           4,
        padding:       '9px 14px 9px 0',
        background:    active ? '#E5EFF8' : 'transparent',
        border:        'none',
        borderLeft:    active ? '2px solid var(--accent-ocean)' : '2px solid transparent',
        paddingLeft:   active ? 12 : 14,
        cursor:        'pointer',
        textAlign:     'left',
        transition:    'all 140ms',
        borderBottom:  '1px solid var(--border-ui)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <div
          style={{
            width:        6,
            height:       6,
            borderRadius: '50%',
            background:   dotColor,
            flexShrink:   0,
          }}
        />
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      9,
            color:         active ? 'var(--accent-ocean)' : 'var(--text-muted)',
            letterSpacing: '0.04em',
          }}
        >
          {float.id}
        </span>
      </div>
      <div style={{ paddingLeft: 13, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span
          style={{
            fontFamily: 'var(--font-body)',
            fontSize:   11,
            color:      active ? 'var(--text-primary)' : 'var(--text-dim)',
            fontWeight: active ? 400 : 300,
          }}
        >
          {float.name}
        </span>
        <span
          style={{
            fontFamily:  'var(--font-mono)',
            fontSize:    9,
            color:       tempColor,
            textShadow:  `0 0 6px ${tempColor}88`,
            letterSpacing: '0.04em',
          }}
        >
          SST {float.temperature.toFixed(1)} °C
        </span>
      </div>
    </button>
  );
}

/* ================================================================
   STAT PILL  (float info strip)
   ================================================================ */
function StatPill({
  label,
  value,
  bg,
  textColor,
}: {
  label: string;
  value: string;
  bg: string;
  textColor: string;
}) {
  return (
    <div style={{
      display:       'flex',
      flexDirection: 'column',
      gap:           3,
      background:    bg,
      borderRadius:  6,
      padding:       '6px 12px',
    }}>
      <span
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      7,
          letterSpacing: '0.18em',
          color:         textColor,
          textTransform: 'uppercase' as const,
          opacity:       0.7,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      13,
          fontWeight:    500,
          color:         textColor,
          letterSpacing: '0.04em',
        }}
      >
        {value}
      </span>
    </div>
  );
}

/* ================================================================
   LEGEND ITEM
   ================================================================ */
function LegendItem({
  color,
  label,
  dashed,
}: {
  color: string;
  label: string;
  dashed: boolean;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <svg width={22} height={10} style={{ flexShrink: 0 }}>
        <line
          x1={0} y1={5} x2={22} y2={5}
          stroke={color}
          strokeWidth={2}
          strokeDasharray={dashed ? '5 3' : undefined}
        />
        {!dashed && <circle cx={11} cy={5} r={3} fill={color} />}
      </svg>
      <span
        style={{
          fontFamily: 'var(--font-body)',
          fontSize:   11,
          color:      'var(--text-muted)',
        }}
      >
        {label}
      </span>
    </div>
  );
}

/* ================================================================
   CUSTOM Y-AXIS TICK  (depth labels with zone coloring)
   ================================================================ */
function DepthTick(props: {
  x?: number;
  y?: number;
  payload?: { value: number };
}) {
  const { x = 0, y = 0, payload } = props;
  if (!payload) return null;
  const depth = payload.value;
  const color = depth <= 200 ? '#0D9E7E' : '#0B7EC8';

  return (
    <text
      x={x}
      y={y}
      dy={4}
      textAnchor="end"
      fontFamily="JetBrains Mono, monospace"
      fontSize={9}
      fill={color}
      style={{ letterSpacing: '0.04em' }}
    >
      {depth}m
    </text>
  );
}

/* ================================================================
   PAGE
   ================================================================ */
const ProfilePage: NextPage = () => {
  const [selectedId, setSelectedId] = useState<string>(ARGO_FLOATS[0].id);

  const selectedFloat = ARGO_FLOATS.find(f => f.id === selectedId) ?? ARGO_FLOATS[0];
  const profileData   = useMemo<ProfilePoint[]>(
    () => generateProfile(selectedId),
    [selectedId],
  );

  // Derived stats from profile
  const surface   = profileData[0];
  const deepest   = profileData[profileData.length - 1];

  // Thermocline depth = depth of maximum temperature gradient
  const thermoclineDepth = profileData.slice(1).reduce<{ depth: number; grad: number }>(
    (best, pt, i) => {
      const dT = Math.abs(profileData[i].temperature - pt.temperature);
      const dZ = pt.depth - profileData[i].depth;
      const grad = dZ > 0 ? dT / dZ : 0;
      return grad > best.grad ? { depth: pt.depth, grad } : best;
    },
    { depth: 0, grad: 0 },
  ).depth;

  return (
    <>
      <Head>
        <title>Depth Profiles — FloatChat ARGO</title>
      </Head>

      <DashboardLayout title="Depth Profiles">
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
          {/* ── Page title ── */}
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
              Depth Profiles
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
              Vertical ocean structure · Temperature &amp; Salinity vs. Depth
            </p>
          </div>

          {/* ── Main content ── */}
          <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 14 }}>

            {/* ── Float selector ── */}
            <div
              className="panel"
              style={{
                width:         224,
                flexShrink:    0,
                borderRadius:  10,
                overflow:      'hidden',
                display:       'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  padding:      '12px 14px',
                  borderBottom: '1px solid var(--bg-surface)',
                  flexShrink:   0,
                }}
              >
                <div
                  style={{
                    fontFamily:    'var(--font-mono)',
                    fontSize:      8,
                    letterSpacing: '0.18em',
                    color:         'var(--text-muted)',
                    textTransform: 'uppercase',
                  }}
                >
                  Select Float
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize:   11,
                    color:      'var(--text-dim)',
                    marginTop:  3,
                  }}
                >
                  {ARGO_FLOATS.length} instruments in fleet
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {ARGO_FLOATS.map(f => (
                  <FloatListItem
                    key={f.id}
                    float={f}
                    active={f.id === selectedId}
                    onClick={() => setSelectedId(f.id)}
                  />
                ))}
              </div>
            </div>

            {/* ── Chart column ── */}
            <div
              style={{
                flex:          1,
                minWidth:      0,
                display:       'flex',
                flexDirection: 'column',
                gap:           12,
              }}
            >
              {/* Float info strip */}
              <div
                className="panel corner-bracket"
                style={{
                  borderRadius: 10,
                  padding:      '12px 20px',
                  display:      'flex',
                  alignItems:   'center',
                  gap:          28,
                  flexShrink:   0,
                  flexWrap:     'wrap',
                }}
              >
                {/* ID */}
                <div style={{
                  display:       'flex',
                  flexDirection: 'column',
                  gap:           3,
                  background:    '#334155',
                  borderRadius:  6,
                  padding:       '6px 12px',
                }}>
                  <span
                    style={{
                      fontFamily:    'var(--font-mono)',
                      fontSize:      7,
                      letterSpacing: '0.18em',
                      color:         'rgba(255,255,255,0.6)',
                      textTransform: 'uppercase',
                    }}
                  >
                    Float ID
                  </span>
                  <span
                    style={{
                      fontFamily:    'var(--font-mono)',
                      fontSize:      12,
                      color:         '#FFFFFF',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {selectedFloat.id}
                  </span>
                </div>

                {/* Divider */}
                <div style={{ width: 1, height: 28, background: 'var(--border-ui)' }} />

                <StatPill
                  label="Surface SST"
                  value={`${surface.temperature.toFixed(1)} °C`}
                  bg="#FEF3C7"
                  textColor="#D97706"
                />
                <StatPill
                  label="Thermocline Depth"
                  value={`${thermoclineDepth} m`}
                  bg="#D1FAE5"
                  textColor="#059669"
                />
                <StatPill
                  label="1000 m Temp"
                  value={`${deepest.temperature.toFixed(1)} °C`}
                  bg="#EDE9FE"
                  textColor="#7C3AED"
                />
                <StatPill
                  label="Surface Salinity"
                  value={`${surface.salinity.toFixed(2)} PSU`}
                  bg="#DBEAFE"
                  textColor="#2563EB"
                />

                {/* Divider */}
                <div style={{ width: 1, height: 28, background: 'var(--border-ui)' }} />

                {/* Legend */}
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 20 }}>
                  <LegendItem color={TEMP_COLOR} label="Temperature" dashed={false} />
                  <LegendItem color={SAL_COLOR}  label="Salinity"    dashed={true}  />
                </div>
              </div>

              {/* ── Chart panel ── */}
              <div
                className="panel"
                style={{
                  flex:         1,
                  minHeight:    0,
                  borderRadius: 10,
                  padding:      '14px 12px 8px 0',
                  display:      'flex',
                  flexDirection: 'column',
                }}
              >
                <div className="chart-scroll-wrap" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    layout="vertical"
                    data={profileData}
                    margin={{ top: 28, right: 24, bottom: 30, left: 10 }}
                  >
                    {/* ── Zone band: Epipelagic 0–200 m ── */}
                    <ReferenceArea
                      y1={0}
                      y2={200}
                      fill="rgba(59,130,246,0.04)"
                      stroke="none"
                      label={(props: unknown) => (
                        <ZoneLabel
                          viewBox={(props as { viewBox?: ZoneViewBox }).viewBox}
                          name="EPIPELAGIC"
                          sub="sunlight zone · 0 – 200 m"
                          color="rgba(93,202,165,0.65)"
                        />
                      )}
                    />

                    {/* ── Zone band: Mesopelagic 200–1000 m ── */}
                    <ReferenceArea
                      y1={200}
                      y2={1000}
                      fill="rgba(124,58,237,0.05)"
                      stroke="none"
                      label={(props: unknown) => (
                        <ZoneLabel
                          viewBox={(props as { viewBox?: ZoneViewBox }).viewBox}
                          name="MESOPELAGIC"
                          sub="twilight zone · 200 – 1000 m"
                          color="rgba(55,138,221,0.65)"
                        />
                      )}
                    />

                    {/* ── Zone boundary line ── */}
                    <ReferenceLine
                      y={200}
                      stroke="#CBD5E1"
                      strokeDasharray="4 4"
                      strokeWidth={1}
                    />

                    {/* ── Grid ── */}
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E8EEF4"
                      horizontal={false}
                    />

                    {/* ── Y axis — depth (inverted: 0 at top) ── */}
                    <YAxis
                      dataKey="depth"
                      type="number"
                      domain={[0, 1000]}
                      reversed
                      ticks={[0, 50, 100, 150, 200, 300, 500, 750, 1000]}
                      tick={<DepthTick />}
                      axisLine={{ stroke: '#CDD7E2' }}
                      tickLine={false}
                      width={46}
                    />

                    {/* ── X axis — temperature (bottom) ── */}
                    <XAxis
                      xAxisId="temp"
                      type="number"
                      domain={[0, 32]}
                      orientation="bottom"
                      ticks={[0, 5, 10, 15, 20, 25, 30]}
                      tickFormatter={v => `${v}°`}
                      tick={{
                        fill:       TEMP_COLOR,
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize:   9,
                        opacity:    0.80,
                      }}
                      axisLine={{ stroke: `${TEMP_COLOR}33` }}
                      tickLine={false}
                      label={{
                        value:    'TEMPERATURE  (°C)',
                        position: 'insideBottom',
                        offset:   -12,
                        style: {
                          fontFamily:    'JetBrains Mono, monospace',
                          fontSize:      8,
                          fill:          `${TEMP_COLOR}70`,
                          letterSpacing: '0.10em',
                        },
                      }}
                    />

                    {/* ── X axis — salinity (top) ── */}
                    <XAxis
                      xAxisId="sal"
                      type="number"
                      domain={[34.5, 35.6]}
                      orientation="top"
                      ticks={[34.6, 34.8, 35.0, 35.2, 35.4]}
                      tickFormatter={v => v.toFixed(1)}
                      tick={{
                        fill:       SAL_COLOR,
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize:   9,
                        opacity:    0.80,
                      }}
                      axisLine={{ stroke: `${SAL_COLOR}33` }}
                      tickLine={false}
                      label={{
                        value:    'SALINITY  (PSU)',
                        position: 'insideTop',
                        offset:   -16,
                        style: {
                          fontFamily:    'JetBrains Mono, monospace',
                          fontSize:      8,
                          fill:          `${SAL_COLOR}70`,
                          letterSpacing: '0.10em',
                        },
                      }}
                    />

                    {/* ── Temperature line — coral, solid ── */}
                    <Line
                      xAxisId="temp"
                      dataKey="temperature"
                      type="monotone"
                      stroke={TEMP_COLOR}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{
                        r:           4,
                        fill:        TEMP_COLOR,
                        stroke:      `${TEMP_COLOR}55`,
                        strokeWidth: 7,
                      }}
                      isAnimationActive
                    />

                    {/* ── Salinity line — teal, dashed ── */}
                    <Line
                      xAxisId="sal"
                      dataKey="salinity"
                      type="monotone"
                      stroke={SAL_COLOR}
                      strokeWidth={2}
                      strokeDasharray="6 3"
                      dot={false}
                      activeDot={{
                        r:           4,
                        fill:        SAL_COLOR,
                        stroke:      `${SAL_COLOR}55`,
                        strokeWidth: 7,
                      }}
                      isAnimationActive
                    />

                    {/* ── Crosshair tooltip ── */}
                    <Tooltip
                      content={<ProfileTooltip />}
                      cursor={{
                        fill:        'rgba(11,126,200,0.04)',
                        stroke:      'rgba(11,126,200,0.18)',
                        strokeWidth: 1,
                      }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </>
  );
};

export default ProfilePage;
