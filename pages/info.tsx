import React, { useState, useEffect } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';

/* ================================================================
   COUNT-UP HOOK
   ================================================================ */
function useCountUp(target: number, duration = 1500): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let rafId: number;
    let startTime: number | null = null;
    const tick = (ts: number) => {
      if (!startTime) startTime = ts;
      const t = Math.min((ts - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(target * ease));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);
  return val;
}

/* ================================================================
   DATA
   ================================================================ */
const COVERAGE_BARS = [
  { label: 'ARABIAN SEA',           pct: 78, floats: 412, color: 'var(--accent-ocean)' },
  { label: 'BAY OF BENGAL',         pct: 65, floats: 287, color: 'var(--accent-teal)'  },
  { label: 'SOUTHERN INDIAN OCEAN', pct: 45, floats: 194, color: 'var(--accent-depth)' },
  { label: 'EQUATORIAL ZONE',       pct: 52, floats: 231, color: 'var(--accent-amber)' },
];

const MISSION_ITEMS = [
  {
    label: 'HEAT TRANSPORT',
    desc:  'Quantifying meridional overturning circulation and inter-basin heat exchange across the Indian Ocean.',
  },
  {
    label: 'MONSOON DYNAMICS',
    desc:  'Correlating subsurface SST patterns with the onset timing and intensity of the Indian Summer Monsoon.',
  },
  {
    label: 'OXYGEN MINIMUM ZONES',
    desc:  'Monitoring the expansion of OMZs in the Arabian Sea and their impact on deep-sea biodiversity.',
  },
  {
    label: 'CARBON FLUX',
    desc:  'Estimating CO₂ uptake at the air–sea interface across key upwelling and downwelling regions.',
  },
  {
    label: 'DEEP WATER FORMATION',
    desc:  'Tracking Circumpolar Deep Water intrusion events and their effect on nutrient cycling.',
  },
];

type RegionKey = 'arabian' | 'bengal' | 'southern';

const REGION_DATA: Record<RegionKey, { label: string; floats: number; coverage: number; temp: string; depth: string }> = {
  arabian: { label: 'ARABIAN SEA',        floats: 412, coverage: 78, temp: '27.4 °C', depth: '3,490 m avg' },
  bengal:  { label: 'BAY OF BENGAL',      floats: 287, coverage: 65, temp: '28.1 °C', depth: '2,640 m avg' },
  southern:{ label: 'SOUTHERN IO',        floats: 194, coverage: 45, temp: '12.3 °C', depth: '3,890 m avg' },
};

const EXTERNAL_LINKS = [
  { label: 'INCOIS',       sub: 'Indian National Centre for Ocean Information Services', color: 'var(--accent-ocean)' },
  { label: 'GLOBAL ARGO',  sub: 'International Argo Program · Argo Steering Team',      color: 'var(--accent-ocean)' },
  { label: 'EURO-ARGO',    sub: 'European Research Infrastructure Consortium',           color: 'var(--accent-ocean)' },
];

/* ================================================================
   SONAR SWEEP BAR
   ================================================================ */
function SonarBar({
  label, pct, floats, color, delay, visible,
}: {
  label: string; pct: number; floats: number;
  color: string; delay: number; visible: boolean;
}) {
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:7 }}>
        <span style={{
          fontFamily:'var(--font-display)', fontWeight:300,
          fontSize:9, letterSpacing:'0.16em', textTransform:'uppercase',
          color:'var(--text-muted)',
        }}>
          {label}
        </span>
        <div style={{ display:'flex', gap:14, alignItems:'baseline' }}>
          <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--text-dim)', letterSpacing:'0.06em' }}>
            {floats} floats
          </span>
          <span style={{ fontFamily:'var(--font-mono)', fontSize:12, color, letterSpacing:'0.04em', minWidth:32, textAlign:'right' }}>
            {pct}%
          </span>
        </div>
      </div>

      {/* Bar track */}
      <div style={{
        height:8, background:'#CDD7E2',
        borderRadius:4, overflow:'visible', position:'relative',
      }}>
        {/* Tick marks */}
        {[25, 50, 75].map(t => (
          <div key={t} style={{
            position:'absolute', left:`${t}%`, top:0,
            width:1, height:'100%',
            background:'#CBD5E1', pointerEvents:'none',
          }} />
        ))}

        {/* Sweep fill */}
        <div style={{
          height:'100%',
          width: visible ? `${pct}%` : '0%',
          background: `linear-gradient(90deg, ${color}44, ${color}CC)`,
          borderRadius:4,
          transition: `width 920ms ${delay}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          position:'relative', overflow:'visible',
        }}>
          {/* Glowing leading edge */}
          <div style={{
            position:'absolute', right:-1, top:-3,
            width:3, height:14, borderRadius:2,
            background: color,
            boxShadow: 'none',
            opacity: visible ? 1 : 0,
            transition: `opacity 200ms ${delay + 700}ms ease`,
          }} />
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   INDIAN OCEAN SVG
   viewBox 0 0 400 460
   approx mapping: x = (lon - 30) * 4.0,  y = (35 - lat) * 4.5
   ================================================================ */
function IndianOceanSVG({
  activeRegion, onHover, onLeave,
}: {
  activeRegion: RegionKey | null;
  onHover: (r: RegionKey) => void;
  onLeave: () => void;
}) {
  const fill   = (k: RegionKey) => activeRegion === k ? 'rgba(11,126,200,0.18)' : 'rgba(11,126,200,0.07)';
  const stroke = (k: RegionKey) => activeRegion === k ? 'rgba(11,126,200,0.55)' : 'rgba(11,126,200,0.22)';
  const gFilter = (k: RegionKey) => activeRegion === k ? 'url(#regionGlow)' : 'none';

  return (
    <svg viewBox="0 0 400 460" width="100%" style={{ display:'block' }}>
      <defs>
        <filter id="regionGlow" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <pattern id="ioGrid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0L0 0 0 40" fill="none" stroke="rgba(11,126,200,0.08)" strokeWidth="0.5" />
        </pattern>
      </defs>

      {/* Background grid */}
      <rect width="400" height="460" fill="url(#ioGrid)" />

      {/* ── ARABIAN SEA ── */}
      <path
        d="M 56,108 L 54,84 L 108,52 L 152,38 L 170,92 L 186,124
           L 145,172 L 90,172 L 50,172 Z"
        fill={fill('arabian')}
        stroke={stroke('arabian')}
        strokeWidth="1"
        filter={gFilter('arabian')}
        style={{ cursor:'pointer', transition:'fill 0.22s ease' }}
        onMouseEnter={() => onHover('arabian')}
        onMouseLeave={onLeave}
      />

      {/* ── BAY OF BENGAL ── */}
      <path
        d="M 186,124 L 192,108 L 232,52 L 250,46 L 272,84 L 296,150
           L 262,178 L 220,184 L 186,162 Z"
        fill={fill('bengal')}
        stroke={stroke('bengal')}
        strokeWidth="1"
        filter={gFilter('bengal')}
        style={{ cursor:'pointer', transition:'fill 0.22s ease' }}
        onMouseEnter={() => onHover('bengal')}
        onMouseLeave={onLeave}
      />

      {/* ── SOUTHERN INDIAN OCEAN ── */}
      <path
        d="M 18,172 L 50,172 L 90,172 L 145,172 L 186,162
           L 220,184 L 262,178 L 296,150 L 338,222 L 340,308
           L 258,420 L 108,420 L 16,318 L 18,238 Z"
        fill={fill('southern')}
        stroke={stroke('southern')}
        strokeWidth="1"
        filter={gFilter('southern')}
        style={{ cursor:'pointer', transition:'fill 0.22s ease' }}
        onMouseEnter={() => onHover('southern')}
        onMouseLeave={onLeave}
      />

      {/* ── OVERALL OCEAN OUTLINE ── */}
      <path
        d="M 18,172 L 18,238 L 16,318 L 108,420 L 258,420
           L 340,308 L 338,222 L 296,150 L 272,84 L 250,46
           L 232,52 L 192,108 L 186,124 L 170,92 L 152,38
           L 108,52 L 54,84 L 56,108 L 50,172 Z"
        fill="none"
        stroke="rgba(93,202,165,0.40)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* ── INDIA PENINSULA (landmass overlay) ── */}
      <path
        d="M 154,40 L 170,92 L 186,124 L 192,108 L 196,78 L 182,42 Z"
        fill="rgba(10,22,40,0.75)"
        stroke="rgba(93,202,165,0.22)"
        strokeWidth="0.8"
      />
      {/* Sri Lanka */}
      <ellipse cx="201" cy="135" rx="4.5" ry="5.5"
        fill="rgba(10,22,40,0.75)" stroke="rgba(93,202,165,0.18)" strokeWidth="0.8" />

      {/* ── EAST AFRICA COAST (landmass hint) ── */}
      <path
        d="M 0,80 L 50,84 L 56,108 L 50,172 L 18,172 L 16,318 L 0,308 Z"
        fill="rgba(10,22,40,0.68)"
        stroke="rgba(93,202,165,0.18)"
        strokeWidth="0.8"
      />

      {/* ── ARABIAN PENINSULA HINT ── */}
      <path
        d="M 108,52 L 54,84 L 54,60 L 90,30 Z"
        fill="rgba(240,244,248,0.80)"
        stroke="rgba(11,126,200,0.20)"
        strokeWidth="0.8"
      />

      {/* ── FLOAT DOTS ── */}
      {([
        [86,116],[105,102],[74,132],[118,145],[130,118],[98,138],
        [240,118],[258,148],[218,132],[268,106],[244,92],[280,136],
        [138,282],[196,310],[242,342],[158,350],[100,290],[175,390],
        [280,268],[320,294],[220,378],[300,340],
      ] as [number,number][]).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.2"
          fill="var(--accent-ocean)" opacity="0.70"
          style={{ filter:'drop-shadow(0 1px 2px rgba(0,0,0,0.20))' }}
        />
      ))}

      {/* Sonar pulse rings on three floats */}
      {([[86,116,0],[240,118,0.8],[196,310,1.6]] as [number,number,number][]).map(([cx,cy,delay],i) => (
        <circle key={`r${i}`} cx={cx} cy={cy} r="9"
          fill="none" stroke="rgba(11,126,200,0.35)" strokeWidth="1"
          style={{ animation:`sonar-ping 2.4s ${delay}s ease-out infinite` }}
        />
      ))}

      {/* ── REGION LABELS ── */}
      <text x="96"  y="128" fontFamily="Orbitron,sans-serif" fontWeight="300" fontSize="7.5"
        fill="rgba(11,126,200,0.55)" letterSpacing="2.5" textAnchor="middle">ARABIAN</text>
      <text x="96"  y="140" fontFamily="Orbitron,sans-serif" fontWeight="300" fontSize="7.5"
        fill="rgba(11,126,200,0.55)" letterSpacing="2.5" textAnchor="middle">SEA</text>

      <text x="236" y="120" fontFamily="Orbitron,sans-serif" fontWeight="300" fontSize="7.5"
        fill="rgba(11,126,200,0.55)" letterSpacing="2.5" textAnchor="middle">BAY OF</text>
      <text x="236" y="132" fontFamily="Orbitron,sans-serif" fontWeight="300" fontSize="7.5"
        fill="rgba(11,126,200,0.55)" letterSpacing="2.5" textAnchor="middle">BENGAL</text>

      <text x="184" y="305" fontFamily="Orbitron,sans-serif" fontWeight="300" fontSize="7.5"
        fill="rgba(11,126,200,0.55)" letterSpacing="2.5" textAnchor="middle">SOUTHERN</text>
      <text x="184" y="317" fontFamily="Orbitron,sans-serif" fontWeight="300" fontSize="7.5"
        fill="rgba(11,126,200,0.55)" letterSpacing="2.5" textAnchor="middle">INDIAN OCEAN</text>

      {/* ── COORDINATE LABELS ── */}
      <text x="8"   y="176" fontFamily="JetBrains Mono,monospace" fontSize="7"
        fill="rgba(11,126,200,0.35)" textAnchor="start">0°</text>
      <text x="8"   y="247" fontFamily="JetBrains Mono,monospace" fontSize="7"
        fill="rgba(11,126,200,0.35)" textAnchor="start">20°S</text>
      <text x="8"   y="322" fontFamily="JetBrains Mono,monospace" fontSize="7"
        fill="rgba(11,126,200,0.35)" textAnchor="start">40°S</text>
      <text x="54"  y="450" fontFamily="JetBrains Mono,monospace" fontSize="7"
        fill="rgba(11,126,200,0.35)" textAnchor="middle">45°E</text>
      <text x="186" y="450" fontFamily="JetBrains Mono,monospace" fontSize="7"
        fill="rgba(11,126,200,0.35)" textAnchor="middle">75°E</text>
      <text x="296" y="450" fontFamily="JetBrains Mono,monospace" fontSize="7"
        fill="rgba(11,126,200,0.35)" textAnchor="middle">105°E</text>

      {/* Equator line */}
      <line x1="18" y1="172" x2="360" y2="172"
        stroke="rgba(93,202,165,0.14)" strokeWidth="0.8" strokeDasharray="4 6" />
      <text x="362" y="175" fontFamily="JetBrains Mono,monospace" fontSize="7"
        fill="rgba(11,126,200,0.35)">EQ</text>
    </svg>
  );
}

/* ================================================================
   PAGE
   ================================================================ */
const InfoPage: NextPage = () => {
  const [barsVisible,  setBarsVisible]  = useState(false);
  const [activeRegion, setActiveRegion] = useState<RegionKey | null>(null);

  const floatCount   = useCountUp(3800,  1500);
  const profileCount = useCountUp(100000, 1900);
  const countryCount = useCountUp(30,    1200);

  useEffect(() => {
    const t = setTimeout(() => setBarsVisible(true), 350);
    return () => clearTimeout(t);
  }, []);

  const regionInfo = activeRegion ? REGION_DATA[activeRegion] : null;

  return (
    <DashboardLayout>
      <Head><title>FloatChat — ARGO Info</title></Head>

      <div style={{ padding:'24px 28px', display:'flex', flexDirection:'column', gap:24, overflowY:'auto', height:'100%' }}>

        {/* ── PAGE TITLE ── */}
        <div style={{ display:'flex', alignItems:'baseline', gap:12 }}>
          <h1 style={{
            margin:0, fontFamily:'var(--font-display)', fontWeight:300,
            fontSize:15, letterSpacing:'0.18em', textTransform:'uppercase',
            color:'var(--text-primary)',
          }}>
            ARGO PROGRAMME
          </h1>
          <span style={{
            fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.12em',
            color:'var(--text-muted)', textTransform:'uppercase',
          }}>
            GLOBAL OCEAN OBSERVING SYSTEM
          </span>
        </div>

        {/* ════════════════════════════════════════════════════════
            TWO-COLUMN LAYOUT  (60 / 40)
            ════════════════════════════════════════════════════════ */}
        <div style={{ display:'grid', gridTemplateColumns:'3fr 2fr', gap:24, alignItems:'start' }}>

          {/* ─── LEFT COLUMN ─── */}
          <div style={{ display:'flex', flexDirection:'column', gap:24 }}>

            {/* ── HERO STATS ── */}
            <div
              className="panel scanline corner-bracket"
              style={{ borderRadius:10, padding:'30px 32px', position:'relative', overflow:'hidden' }}
            >
              {/* decorative radial bleed */}
              <div style={{
                position:'absolute', bottom:-50, right:-50, width:220, height:220,
                borderRadius:'50%',
                background:'radial-gradient(circle, rgba(93,202,165,0.06) 0%, transparent 68%)',
                pointerEvents:'none',
              }} />

              <div className="label-caps" style={{ marginBottom:24 }}>GLOBAL FLEET STATISTICS</div>

              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)' }}>
                {[
                  { value: floatCount.toLocaleString(),   label:'ACTIVE FLOATS',   sub:'deployed globally',       color:'var(--accent-ocean)' },
                  { value: profileCount.toLocaleString(), label:'PROFILES DAILY',  sub:'vertical ocean casts',    color:'var(--accent-ocean)' },
                  { value: countryCount.toString(),        label:'NATIONS',         sub:'contributing programs',   color:'var(--accent-ocean)' },
                ].map((s, i) => (
                  <div key={i} style={{
                    paddingRight: i < 2 ? 28 : 0,
                    paddingLeft:  i > 0 ? 28 : 0,
                    borderRight:  i < 2 ? '1px solid var(--border-ui)' : 'none',
                  }}>
                    <div style={{
                      fontFamily:'var(--font-display)', fontWeight:400,
                      fontSize:48, letterSpacing:'0.02em', lineHeight:1,
                      color: s.color,
                    }}>
                      {s.value}
                    </div>
                    <div style={{
                      fontFamily:'var(--font-display)', fontWeight:300, fontSize:8.5,
                      letterSpacing:'0.20em', textTransform:'uppercase',
                      color:'var(--text-muted)', marginTop:9,
                    }}>
                      {s.label}
                    </div>
                    <div style={{
                      fontFamily:'var(--font-body)', fontSize:11,
                      color:'var(--text-dim)', marginTop:3,
                    }}>
                      {s.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── SONAR COVERAGE BARS ── */}
            <div className="panel" style={{ borderRadius:10, padding:'22px 26px' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:22 }}>
                <div className="label-caps">INDIAN OCEAN COVERAGE</div>
                <span style={{
                  fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.10em',
                  color:'var(--accent-ocean)', border:'1px solid rgba(11,126,200,0.25)',
                  borderRadius:3, padding:'2px 9px',
                }}>
                  LIVE
                </span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
                {COVERAGE_BARS.map((b, i) => (
                  <SonarBar key={b.label} {...b} delay={i * 130} visible={barsVisible} />
                ))}
              </div>
            </div>

            {/* ── MISSION BRIEFING ── */}
            <div className="panel" style={{ borderRadius:10, padding:'22px 26px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:22 }}>
                <div className="label-caps">MISSION PRIORITIES</div>
                <div className="ticker-line" style={{ flex:1 }} />
              </div>

              <div style={{ display:'flex', flexDirection:'column' }}>
                {MISSION_ITEMS.map((item, i) => (
                  <div key={i} style={{
                    display:'flex', gap:16, paddingTop:14, paddingBottom:14,
                    borderBottom: i < MISSION_ITEMS.length - 1 ? '1px solid var(--border-ui)' : 'none',
                    alignItems:'flex-start',
                  }}>
                    {/* Teal bullet + connector */}
                    <div style={{
                      display:'flex', flexDirection:'column',
                      alignItems:'center', gap:5,
                      paddingTop:3, flexShrink:0,
                    }}>
                      <div style={{
                        width:7, height:7, borderRadius:'50%',
                        background:'var(--accent-teal)',
                        flexShrink:0,
                      }} />
                      {i < MISSION_ITEMS.length - 1 && (
                        <div style={{
                          width:1, flex:1, minHeight:28,
                          background:'var(--border-ui)',
                        }} />
                      )}
                    </div>
                    <div>
                      <div style={{
                        fontFamily:'var(--font-display)', fontWeight:300,
                        fontSize:10, letterSpacing:'0.18em', textTransform:'uppercase',
                        color:'var(--accent-ocean)', marginBottom:6,
                      }}>
                        {item.label}
                      </div>
                      <div style={{
                        fontFamily:'var(--font-body)', fontSize:12,
                        color:'var(--text-muted)', lineHeight:1.65,
                      }}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── EXTERNAL LINK BUTTONS ── */}
            <div style={{ display:'flex', gap:12 }}>
              {EXTERNAL_LINKS.map(({ label, sub, color }) => (
                <div
                  key={label}
                  className="panel corner-bracket"
                  style={{
                    flex:1, borderRadius:8, padding:'14px 16px', cursor:'pointer',
                    transition:'background 0.15s ease, box-shadow 0.15s ease',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background  = '#E5EFF8';
                    e.currentTarget.style.boxShadow   = '0 2px 8px rgba(11,126,200,0.10)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background  = '#F2F6FA';
                    e.currentTarget.style.boxShadow   = '0 1px 4px rgba(0,0,0,0.06)';
                  }}
                >
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:7 }}>
                    <span style={{
                      fontFamily:'var(--font-display)', fontWeight:300,
                      fontSize:9.5, letterSpacing:'0.18em', textTransform:'uppercase',
                      color,
                    }}>
                      {label}
                    </span>
                    {/* External link arrow */}
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2 8L8 2M8 2H4M8 2V6" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div style={{
                    fontFamily:'var(--font-body)', fontSize:10,
                    color:'var(--text-dim)', lineHeight:1.5,
                  }}>
                    {sub}
                  </div>
                </div>
              ))}
            </div>

          </div>{/* end LEFT */}

          {/* ─── RIGHT COLUMN ─── */}
          <div style={{ display:'flex', flexDirection:'column', gap:14, position:'sticky', top:0 }}>

            {/* SVG Map Panel */}
            <div
              className="panel corner-bracket scanline"
              style={{ borderRadius:10, padding:'16px 16px 12px', overflow:'hidden' }}
            >
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                <div className="label-caps">FLOAT DISTRIBUTION</div>
                <span style={{
                  fontFamily:'var(--font-mono)', fontSize:8, letterSpacing:'0.10em',
                  color:'var(--text-dim)',
                }}>
                  INDIAN OCEAN BASIN
                </span>
              </div>

              <IndianOceanSVG
                activeRegion={activeRegion}
                onHover={setActiveRegion}
                onLeave={() => setActiveRegion(null)}
              />

              <div style={{
                marginTop:6, fontFamily:'var(--font-mono)', fontSize:7.5,
                color:'var(--text-dim)', letterSpacing:'0.10em', textAlign:'center',
                textTransform:'uppercase',
              }}>
                Hover region to inspect
              </div>
            </div>

            {/* Region detail card (appears on hover) */}
            {regionInfo ? (
              <div
                className="panel animate-slide-in-up"
                style={{
                  borderRadius:8, padding:'14px 18px',
                  border:'1px solid rgba(93,202,165,0.28)',
                  boxShadow:'0 0 20px rgba(93,202,165,0.08)',
                }}
              >
                <div style={{
                  fontFamily:'var(--font-display)', fontWeight:300,
                  fontSize:10, letterSpacing:'0.20em', textTransform:'uppercase',
                  color:'var(--accent-glow)', marginBottom:14,
                }}>
                  {regionInfo.label}
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  {[
                    { k:'FLOATS',   v: regionInfo.floats.toString()   },
                    { k:'COVERAGE', v: `${regionInfo.coverage}%`       },
                    { k:'AVG SST',  v: regionInfo.temp                 },
                    { k:'DEPTH',    v: regionInfo.depth                },
                  ].map(({ k, v }) => (
                    <div key={k}>
                      <div style={{
                        fontFamily:'var(--font-mono)', fontSize:7.5, letterSpacing:'0.14em',
                        textTransform:'uppercase', color:'var(--text-dim)', marginBottom:4,
                      }}>
                        {k}
                      </div>
                      <div style={{
                        fontFamily:'var(--font-mono)', fontSize:13,
                        color:'var(--text-primary)', letterSpacing:'0.04em',
                      }}>
                        {v}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{
                padding:'14px 18px', borderRadius:8, textAlign:'center',
                border:'1px solid rgba(93,202,165,0.09)',
                background:'rgba(10,22,40,0.40)',
              }}>
                <div style={{
                  fontFamily:'var(--font-mono)', fontSize:9,
                  color:'var(--text-dim)', letterSpacing:'0.12em',
                  textTransform:'uppercase',
                }}>
                  SELECT REGION TO INSPECT
                </div>
              </div>
            )}

            {/* About ARGO blurb */}
            <div className="panel" style={{ borderRadius:8, padding:'16px 18px' }}>
              <div className="label-caps" style={{ marginBottom:11 }}>ABOUT ARGO</div>
              <p style={{
                fontFamily:'var(--font-body)', fontSize:11.5,
                color:'var(--text-muted)', lineHeight:1.68, margin:0,
              }}>
                The Argo programme is a global array of free-drifting profiling floats that
                measure temperature, salinity, and biogeochemical variables throughout the
                upper 2,000 m of the ocean. Each float dives to a parking depth of 1,000 m,
                drifts for ~10 days, descends to 2,000 m, then ascends while profiling.
              </p>

              <div style={{ marginTop:12, display:'flex', gap:7, flexWrap:'wrap' }}>
                {['FREE ACCESS', 'REAL-TIME', 'GLOBAL COVERAGE', 'GDAC HOSTED'].map(tag => (
                  <span key={tag} style={{
                    fontFamily:'var(--font-mono)', fontSize:7.5, letterSpacing:'0.12em',
                    color:'var(--text-dim)', padding:'2px 8px',
                    border:'1px solid rgba(93,202,165,0.12)', borderRadius:3,
                  }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Float cycle diagram */}
            <div className="panel" style={{ borderRadius:8, padding:'16px 18px' }}>
              <div className="label-caps" style={{ marginBottom:14 }}>FLOAT CYCLE</div>

              {/* Simplified depth cycle diagram */}
              <div style={{ position:'relative', height:90 }}>
                {/* Depth axis */}
                <div style={{
                  position:'absolute', left:30, top:0, bottom:0, width:1,
                  background:'rgba(93,202,165,0.18)',
                }} />

                {/* Cycle path */}
                <svg viewBox="0 0 280 90" width="100%" height="90" style={{ position:'absolute', inset:0 }}>
                  {/* Float path line */}
                  <polyline
                    points="30,10 30,60 30,85 90,85 150,60 200,10 260,10"
                    fill="none" stroke="var(--accent-bio)" strokeWidth="1.5"
                    strokeDasharray="4 3" strokeLinecap="round"
                  />
                  {/* Float position dots */}
                  {([[30,10,'surface'],[30,60,'1000m park'],[30,85,'2000m profile'],[200,10,'transmit']] as [number,number,string][]).map(([x,y,label],i) => (
                    <g key={i}>
                      <circle cx={x} cy={y} r="3.5" fill="var(--accent-bio)"
                        style={{ filter:'drop-shadow(0 0 4px rgba(93,202,165,0.8))' }} />
                      <text x={x+6} y={y+3}
                        fontFamily="JetBrains Mono,monospace" fontSize="7"
                        fill="rgba(74,109,140,0.85)" letterSpacing="0.5">
                        {label}
                      </text>
                    </g>
                  ))}
                  {/* Phase labels */}
                  <text x="32"  y="8"  fontFamily="JetBrains Mono,monospace" fontSize="7" fill="rgba(93,202,165,0.45)">0 m</text>
                  <text x="32"  y="62" fontFamily="JetBrains Mono,monospace" fontSize="7" fill="rgba(93,202,165,0.45)">1000 m</text>
                  <text x="32"  y="88" fontFamily="JetBrains Mono,monospace" fontSize="7" fill="rgba(93,202,165,0.45)">2000 m</text>
                </svg>
              </div>

              <div style={{ marginTop:6, display:'flex', justifyContent:'space-between' }}>
                {['DIVE', 'PARK (10d)', 'PROFILE', 'SURFACE', 'TRANSMIT'].map((s, i) => (
                  <span key={i} style={{
                    fontFamily:'var(--font-mono)', fontSize:7, letterSpacing:'0.08em',
                    color:'var(--text-dim)', textTransform:'uppercase',
                  }}>
                    {s}
                  </span>
                ))}
              </div>
            </div>

          </div>{/* end RIGHT */}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default InfoPage;
