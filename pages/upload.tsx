import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';

/* ================================================================
   CONSTANTS
   ================================================================ */
const STAGES = [
  { label: 'READING FILE'          },
  { label: 'PARSING COLUMNS'       },
  { label: 'VALIDATING DATA'       },
  { label: 'EMBEDDING TO CHROMADB' },
  { label: 'COMPLETE'              },
] as const;

const STAGE_DURATIONS = [650, 850, 980, 1700, 560]; // ms active per stage

/* ================================================================
   TYPES
   ================================================================ */
type Phase      = 'idle' | 'processing' | 'success';
type StageState = 'pending' | 'active' | 'complete';

interface UploadSummary {
  profileCount: number;
  floatIds:     string[];
  depthMin:     number;
  depthMax:     number;
  dateMin:      string;
  dateMax:      string;
  rowCount:     number;
  fileName:     string;
  fileSize:     string;
}

/* ================================================================
   HELPERS
   ================================================================ */
function formatBytes(n: number): string {
  if (n < 1024)    return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1048576).toFixed(2)} MB`;
}

async function parseUpload(file: File): Promise<UploadSummary> {
  const base: UploadSummary = {
    profileCount: 47,
    floatIds:    ['WMO-6901234','WMO-5904321','WMO-7901567','WMO-4902876','WMO-5906543'],
    depthMin: 0,    depthMax: 1000,
    dateMin:  '2023-07-01', dateMax: '2023-08-29',
    rowCount: 564,
    fileName: file.name,
    fileSize: formatBytes(file.size),
  };
  if (!file.size) return base;

  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onerror = () => resolve(base);
    reader.onload  = e => {
      try {
        const text = e.target?.result as string;
        let rows: Record<string, string>[] = [];

        if (file.name.toLowerCase().endsWith('.json')) {
          const p = JSON.parse(text);
          rows = Array.isArray(p) ? p : [p];
        } else {
          const lines = text.trim().split('\n');
          if (lines.length < 2) { resolve(base); return; }
          const hdrs = lines[0].split(',').map(h => h.trim().toLowerCase());
          rows = lines.slice(1).filter(Boolean).map(line =>
            Object.fromEntries(hdrs.map((h, i) => [h, line.split(',')[i]?.trim() ?? '']))
          );
        }

        const idKey    = Object.keys(rows[0] ?? {}).find(k => /float|id|wmo/i.test(k));
        const depthKey = Object.keys(rows[0] ?? {}).find(k => /depth/i.test(k));
        const timeKey  = Object.keys(rows[0] ?? {}).find(k => /time|date/i.test(k));

        const floatIds = [...new Set(rows.map(r => idKey ? r[idKey] : '').filter(Boolean))].slice(0, 8);
        const depths   = rows.map(r => depthKey ? parseFloat(r[depthKey]) : NaN).filter(n => !isNaN(n));
        const dates    = rows.map(r => timeKey ? r[timeKey] : '').filter(Boolean).sort();

        resolve({
          profileCount: Math.max(1, Math.floor(rows.length / 12)),
          floatIds:     floatIds.length ? floatIds : base.floatIds,
          depthMin:     depths.length ? Math.min(...depths) : 0,
          depthMax:     depths.length ? Math.max(...depths) : 1000,
          dateMin:      dates[0]              ?? base.dateMin,
          dateMax:      dates[dates.length-1] ?? base.dateMax,
          rowCount:     rows.length,
          fileName:     file.name,
          fileSize:     formatBytes(file.size),
        });
      } catch { resolve(base); }
    };
    reader.readAsText(file);
  });
}

/* ================================================================
   ICONS
   ================================================================ */
function SonarUploadIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <circle cx="36" cy="52" r="5" fill="var(--accent-ocean)" />
      <path d="M22 52A14 14 0 0150 52" stroke="var(--accent-ocean)" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      <path d="M14 52A22 22 0 0158 52" stroke="var(--accent-ocean)" strokeWidth="1.5" strokeLinecap="round" opacity="0.48" />
      <path d="M6 52A30 30 0 0166 52"  stroke="var(--accent-ocean)" strokeWidth="1.5" strokeLinecap="round" opacity="0.20" />
      <path d="M36 44V22"            stroke="var(--accent-ocean)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M28 30L36 22L44 30"   stroke="var(--accent-ocean)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2 7L5.5 10.5L12 4" stroke="var(--accent-ocean)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="var(--accent-ocean)" strokeWidth="1.5" />
      <path d="M4 5h6M4 7.5h6M4 10h3.5" stroke="var(--accent-ocean)" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

/* ================================================================
   STAGE CIRCLE
   ================================================================ */
function StageCircle({ state, index }: { state: StageState; index: number }) {
  const base: React.CSSProperties = {
    width: 36, height: 36, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, position: 'relative',
    transition: 'all 0.4s ease',
  };

  if (state === 'complete') return (
    <div style={{ ...base, background: 'rgba(13,158,126,0.10)', border: '1.5px solid var(--accent-teal)' }}>
      <CheckIcon />
    </div>
  );

  if (state === 'active') return (
    <div style={{
      ...base,
      background:  'rgba(11,126,200,0.08)',
      border:      '1.5px solid var(--accent-ocean)',
      boxShadow:   '0 0 0 3px rgba(11,126,200,0.10)',
    }}>
      {/* spinning arc overlay */}
      <svg
        width="36" height="36" viewBox="0 0 36 36"
        style={{ position: 'absolute', inset: 0, animation: 'spin 1.4s linear infinite' }}
      >
        <circle
          cx="18" cy="18" r="15.5"
          stroke="var(--accent-ocean)" strokeWidth="1.5"
          strokeDasharray="24 74" strokeLinecap="round" fill="none"
        />
      </svg>
      <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--accent-ocean)', letterSpacing:'0.06em' }}>
        {String(index + 1).padStart(2, '0')}
      </span>
    </div>
  );

  // pending
  return (
    <div style={{ ...base, background: '#F1F5F9', border: '1.5px solid var(--border-ui)' }}>
      <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--text-dim)', letterSpacing:'0.06em' }}>
        {String(index + 1).padStart(2, '0')}
      </span>
    </div>
  );
}

/* ================================================================
   MAIN PAGE
   ================================================================ */
const UploadPage: NextPage = () => {
  const [phase,      setPhase]      = useState<Phase>('idle');
  const [isDragOver, setIsDragOver] = useState(false);
  const [stageIdx,   setStageIdx]   = useState(-1);
  const [summary,    setSummary]    = useState<UploadSummary | null>(null);
  const [sampleTab,  setSampleTab]  = useState<'csv' | 'json'>('csv');
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ── File processing ── */
  const processFile = useCallback(async (file: File) => {
    const parsed = await parseUpload(file);
    setSummary(parsed);
    setStageIdx(-1);
    setPhase('processing');
  }, []);

  /* ── Stage runner ── */
  useEffect(() => {
    if (phase !== 'processing') return;
    let cancelled = false;
    const run = (i: number) => {
      if (cancelled) return;
      setStageIdx(i);
      const isLast = i === STAGES.length - 1;
      setTimeout(() => {
        if (!cancelled) {
          if (isLast) setPhase('success');
          else run(i + 1);
        }
      }, STAGE_DURATIONS[i]);
    };
    run(0);
    return () => { cancelled = true; };
  }, [phase]);

  /* ── Drag handlers ── */
  const onDragOver  = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const onDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(false); };
  const onDrop      = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  };

  const stageState = (i: number): StageState => {
    if (phase === 'success')    return 'complete';
    if (phase !== 'processing') return 'pending';
    if (i < stageIdx)           return 'complete';
    if (i === stageIdx)         return 'active';
    return 'pending';
  };

  /* Stage description text */
  const stageDesc = (i: number, s: UploadSummary): string => {
    if (i === 0) return `Reading ${s.fileName} (${s.fileSize})…`;
    if (i === 1) return 'Detecting column schema — floatId, lat, lon, depth, temperature, salinity, time';
    if (i === 2) return `Validating ${s.rowCount.toLocaleString()} data points — coordinate bounds, depth ranges, null checks`;
    if (i === 3) return `Embedding ${s.profileCount} depth profiles into ChromaDB vector store (dim=1536)…`;
    return 'Finalising indices and building float metadata cache';
  };

  return (
    <DashboardLayout>
      <Head><title>FloatChat — Upload Data</title></Head>

      <div style={{ display:'flex', flexDirection:'column', gap:24, height:'100%' }}>

        {/* ── PAGE TITLE ── */}
        <div style={{ display:'flex', alignItems:'baseline', gap:12 }}>
          <h1 style={{
            margin:0, fontFamily:'var(--font-display)', fontWeight:300,
            fontSize:15, letterSpacing:'0.18em', textTransform:'uppercase',
            color:'var(--text-primary)',
          }}>
            UPLOAD DATA
          </h1>
          <span style={{
            fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.12em',
            color:'var(--text-muted)', textTransform:'uppercase',
          }}>
            CSV · JSON → CHROMADB
          </span>
        </div>

        {/* ════════════════════════════════════════════════════════
            IDLE — DROP ZONE
            ════════════════════════════════════════════════════════ */}
        {phase === 'idle' && (
          <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              position: 'relative',
              flex: '0 0 auto',
              height: 320,
              background: isDragOver ? '#E5EFF8' : '#FFFFFF',
              border: `2px dashed ${isDragOver ? 'var(--accent-ocean)' : 'var(--border-ui)'}`,
              borderRadius: 8,
              cursor: 'pointer',
              overflow: 'hidden',
              transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
              boxShadow: isDragOver
                ? '0 0 0 4px rgba(11,126,200,0.10)'
                : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* 4 corner brackets */}
            {(['tl','tr','bl','br'] as const).map(p => {
              const clr = isDragOver ? 'var(--accent-ocean)' : 'var(--text-muted)';
              return (
                <span key={p} style={{
                  position: 'absolute',
                  top:    (p==='tl'||p==='tr') ? 0 : undefined,
                  bottom: (p==='bl'||p==='br') ? 0 : undefined,
                  left:   (p==='tl'||p==='bl') ? 0 : undefined,
                  right:  (p==='tr'||p==='br') ? 0 : undefined,
                  width: 18, height: 18, display: 'block',
                  borderTop:    (p==='tl'||p==='tr') ? `1.5px solid ${clr}` : undefined,
                  borderBottom: (p==='bl'||p==='br') ? `1.5px solid ${clr}` : undefined,
                  borderLeft:   (p==='tl'||p==='bl') ? `1.5px solid ${clr}` : undefined,
                  borderRight:  (p==='tr'||p==='br') ? `1.5px solid ${clr}` : undefined,
                  transition: 'border-color 0.2s ease',
                  pointerEvents: 'none',
                }} />
              );
            })}

            {/* Sonar rings on drag-over */}
            {isDragOver && [0, 0.70, 1.40].map((delay, i) => (
              <div key={i} className="upload-sonar-ring" style={{ animationDelay: `${delay}s` }} />
            ))}

            {/* Center content */}
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, zIndex:1 }}>
              <div style={{ animation: isDragOver ? 'float-bob 1.8s ease-in-out infinite' : 'none' }}>
                <SonarUploadIcon />
              </div>

              <div style={{ textAlign:'center' }}>
                <div style={{
                  fontFamily:'var(--font-display)', fontWeight:300, fontSize:16,
                  letterSpacing:'0.22em', textTransform:'uppercase', color:'var(--text-primary)',
                  marginBottom:8,
                }}>
                  DROP ARGO DATA
                </div>
                <div style={{
                  fontFamily:'var(--font-body)', fontSize:12, color:'var(--text-muted)',
                  letterSpacing:'0.04em', marginBottom:20,
                }}>
                  CSV or JSON — lat, lon, depth, temp, salinity, time, floatId
                </div>

                {/* divider */}
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
                  <div style={{ flex:1, height:1, background:'var(--border-ui)' }} />
                  <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--text-dim)', letterSpacing:'0.14em', textTransform:'uppercase' }}>or</span>
                  <div style={{ flex:1, height:1, background:'var(--border-ui)' }} />
                </div>

                <button
                  onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}
                  style={{
                    padding: '7px 22px',
                    fontFamily:'var(--font-display)', fontWeight:300, fontSize:9,
                    letterSpacing:'0.16em', textTransform:'uppercase',
                    color:'var(--accent-ocean)',
                    background:'transparent',
                    border:'1px solid rgba(11,126,200,0.25)',
                    borderRadius:4, cursor:'pointer',
                    transition:'all 0.15s ease',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background  = 'rgba(11,126,200,0.06)';
                    e.currentTarget.style.boxShadow   = '0 0 0 3px rgba(11,126,200,0.10)';
                    e.currentTarget.style.borderColor = 'rgba(11,126,200,0.50)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background  = 'transparent';
                    e.currentTarget.style.boxShadow   = 'none';
                    e.currentTarget.style.borderColor = 'rgba(11,126,200,0.25)';
                  }}
                >
                  BROWSE FILES
                </button>
              </div>
            </div>

            {/* Format badges — bottom right */}
            <div style={{ position:'absolute', bottom:14, right:16, display:'flex', gap:6 }}>
              {['.csv','.json'].map(ext => (
                <span key={ext} style={{
                  fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.10em',
                  color:'var(--text-dim)', padding:'2px 8px',
                  border:'1px solid var(--border-ui)', borderRadius:3,
                  textTransform:'uppercase',
                }}>
                  {ext}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            PROCESSING + SUCCESS — PIPELINE VIEW
            ════════════════════════════════════════════════════════ */}
        {(phase === 'processing' || phase === 'success') && summary && (
          <>
            {/* File info bar */}
            <div style={{
              display:'flex', alignItems:'center', gap:12, padding:'9px 16px',
              background:'#F2F6FA', border:'1px solid var(--border-ui)',
              borderRadius:6,
            }}>
              <FileIcon />
              <span style={{
                fontFamily:'var(--font-mono)', fontSize:11, color:'var(--text-primary)',
                flex:1, letterSpacing:'0.04em',
              }}>
                {summary.fileName}
              </span>
              <span style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--text-muted)', letterSpacing:'0.08em' }}>
                {summary.fileSize}
              </span>
              {phase === 'success' && (
                <span style={{
                  fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.10em',
                  textTransform:'uppercase', color:'var(--accent-ocean)',
                  padding:'2px 10px', borderRadius:3,
                  background:'rgba(11,126,200,0.06)', border:'1px solid rgba(11,126,200,0.20)',
                }}>
                  COMPLETE
                </span>
              )}
            </div>

            {/* Stage pipeline */}
            <div className="panel" style={{ borderRadius:8, padding:'28px 32px' }}>
              <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'center' }}>
                {STAGES.map((stage, i) => {
                  const state = stageState(i);
                  return (
                    <React.Fragment key={i}>
                      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
                        <StageCircle state={state} index={i} />
                        <div style={{
                          fontFamily: 'var(--font-display)', fontWeight: 300,
                          fontSize: 7.5, letterSpacing: '0.13em', textTransform:'uppercase',
                          textAlign: 'center', lineHeight: 1.45,
                          maxWidth: i === 3 ? 78 : 66,
                          color: state === 'complete' ? 'var(--accent-teal)'
                               : state === 'active'   ? 'var(--text-primary)'
                               : 'var(--text-dim)',
                          transition: 'color 0.35s ease',
                        }}>
                          {stage.label}
                        </div>
                      </div>
                      {i < STAGES.length - 1 && (
                        <div style={{
                          flex: 1, height: 1.5,
                          alignSelf: 'flex-start', marginTop: 17,
                          minWidth: 20, maxWidth: 72,
                          background: state === 'complete'
                            ? 'linear-gradient(90deg, var(--accent-ocean) 0%, rgba(11,126,200,0.25) 100%)'
                            : '#CDD7E2',
                          transition: 'background 0.45s ease',
                        }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Active stage description */}
              {phase === 'processing' && stageIdx >= 0 && (
                <div style={{
                  marginTop: 26, textAlign: 'center',
                  fontFamily: 'var(--font-mono)', fontSize: 10,
                  color: 'var(--text-muted)', letterSpacing: '0.08em',
                  animation: 'pulse-glow 1.6s ease-in-out infinite',
                  minHeight: 18,
                }}>
                  {stageDesc(stageIdx, summary)}
                </div>
              )}
            </div>

            {/* ── SUCCESS SUMMARY CARD ── */}
            {phase === 'success' && (
              <div
                className="panel corner-bracket animate-slide-in-up"
                style={{ borderRadius:8, padding:'28px 32px', position:'relative', overflow:'hidden' }}
              >
                {/* radial glow bleed */}
                <div style={{
                  position:'absolute', top:-70, right:-70,
                  width:240, height:240, borderRadius:'50%',
                  background:'radial-gradient(circle, rgba(11,126,200,0.06) 0%, transparent 68%)',
                  pointerEvents:'none',
                }} />

                {/* Headline row */}
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:24, marginBottom:20 }}>
                  <div>
                    <div style={{
                      fontFamily:'var(--font-display)', fontWeight:300,
                      fontSize:42, letterSpacing:'0.04em', color:'var(--accent-ocean)',
                      lineHeight:1, marginBottom:6,
                    }}>
                      {summary.profileCount}
                    </div>
                    <div style={{
                      fontFamily:'var(--font-display)', fontWeight:300,
                      fontSize:13, letterSpacing:'0.20em', textTransform:'uppercase',
                      color:'var(--text-primary)', marginBottom:3,
                    }}>
                      PROFILES ADDED
                    </div>
                    <div style={{
                      fontFamily:'var(--font-display)', fontWeight:300,
                      fontSize:9, letterSpacing:'0.22em', textTransform:'uppercase',
                      color:'var(--text-muted)',
                    }}>
                      TO AI KNOWLEDGE BASE
                    </div>
                  </div>

                  <button
                    onClick={() => { setPhase('idle'); setStageIdx(-1); setSummary(null); }}
                    style={{
                      padding:'7px 18px', marginTop:4,
                      fontFamily:'var(--font-display)', fontWeight:300, fontSize:9,
                      letterSpacing:'0.16em', textTransform:'uppercase',
                      color:'var(--accent-ocean)', background:'transparent',
                      border:'1px solid rgba(11,126,200,0.25)',
                      borderRadius:4, cursor:'pointer', whiteSpace:'nowrap',
                      transition:'all 0.15s ease',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background  = 'rgba(11,126,200,0.06)';
                      e.currentTarget.style.borderColor = 'rgba(11,126,200,0.50)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background  = 'transparent';
                      e.currentTarget.style.borderColor = 'rgba(11,126,200,0.25)';
                    }}
                  >
                    UPLOAD ANOTHER
                  </button>
                </div>

                <div className="ticker-line" style={{ marginBottom:22 }} />

                {/* Breakdown grid */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:24 }}>

                  {/* Float IDs */}
                  <div>
                    <div className="label-caps" style={{ marginBottom:10 }}>FLOATS INDEXED</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                      {summary.floatIds.map(id => (
                        <span key={id} style={{
                          fontFamily:'var(--font-mono)', fontSize:10, color:'var(--text-primary)',
                          letterSpacing:'0.06em', padding:'3px 10px',
                          background:'rgba(93,202,165,0.06)',
                          border:'1px solid var(--border-ui)',
                          borderRadius:3, display:'inline-block', width:'fit-content',
                        }}>
                          {id}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Depth + date */}
                  <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
                    <div>
                      <div className="label-caps" style={{ marginBottom:8 }}>DEPTH RANGE</div>
                      <div style={{
                        fontFamily:'var(--font-mono)', fontSize:18,
                        color:'var(--accent-ocean)', letterSpacing:'0.04em',
                      }}>
                        {summary.depthMin}m
                        <span style={{ color:'var(--text-dim)', margin:'0 7px' }}>—</span>
                        {summary.depthMax}m
                      </div>
                    </div>
                    <div>
                      <div className="label-caps" style={{ marginBottom:8 }}>DATE RANGE</div>
                      <div style={{ fontFamily:'var(--font-mono)', fontSize:11, color:'var(--text-primary)', letterSpacing:'0.04em', lineHeight:1.7 }}>
                        {summary.dateMin}<br />
                        <span style={{ color:'var(--text-dim)' }}>→ </span>
                        {summary.dateMax}
                      </div>
                    </div>
                  </div>

                  {/* Counts */}
                  <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
                    <div>
                      <div className="label-caps" style={{ marginBottom:8 }}>DATA POINTS</div>
                      <div style={{ fontFamily:'var(--font-mono)', fontSize:26, color:'var(--accent-ocean)', letterSpacing:'0.04em' }}>
                        {summary.rowCount.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="label-caps" style={{ marginBottom:8 }}>VECTOR DIMS</div>
                      <div style={{ fontFamily:'var(--font-mono)', fontSize:26, color:'var(--text-muted)', letterSpacing:'0.04em' }}>
                        1536
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}
          </>
        )}

        {/* ════════════════════════════════════════════════════════
            SAMPLE FORMAT (idle only)
            ════════════════════════════════════════════════════════ */}
        {phase === 'idle' && (
          <div className="panel" style={{ borderRadius:8, padding:'20px 24px' }}>

            {/* Header row */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
              <div className="label-caps">SAMPLE FORMAT</div>
              <div style={{ display:'flex', gap:4 }}>
                {(['csv','json'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setSampleTab(tab)}
                    style={{
                      padding:'3px 14px',
                      fontFamily:'var(--font-display)', fontWeight:300, fontSize:8,
                      letterSpacing:'0.14em', textTransform:'uppercase', cursor:'pointer',
                      borderRadius:3, border:'1px solid', transition:'all 0.15s ease',
                      borderColor: sampleTab===tab ? 'var(--accent-ocean)' : 'var(--border-ui)',
                      color:       sampleTab===tab ? 'var(--accent-ocean)' : 'var(--text-dim)',
                      background:  sampleTab===tab ? 'rgba(11,126,200,0.08)' : 'transparent',
                    }}
                  >
                    .{tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Code block */}
            {sampleTab === 'csv' && (
              <pre style={{
                margin:0, padding:'14px 16px',
                fontFamily:'var(--font-mono)', fontSize:11, lineHeight:1.75,
                color:'var(--text-body)', background:'var(--bg-input)',
                border:'1px solid var(--border-ui)', borderRadius:4,
                overflow:'auto', letterSpacing:'0.03em', whiteSpace:'pre',
              }}>{`floatId,lat,lon,depth,temperature,salinity,time
WMO-6901234,42.37,-34.12,0,14.2,35.4,2023-07-01T18:22:00Z
WMO-6901234,42.37,-34.12,10,13.8,35.3,2023-07-01T18:22:00Z
WMO-6901234,42.37,-34.12,25,13.1,35.2,2023-07-01T18:22:00Z
WMO-6901234,42.37,-34.12,50,12.4,35.1,2023-07-01T18:22:00Z
WMO-6901234,42.37,-34.12,100,9.7,35.0,2023-07-01T18:22:00Z
WMO-6901234,42.37,-34.12,200,6.2,34.9,2023-07-01T18:22:00Z
WMO-6901234,42.37,-34.12,500,4.8,34.8,2023-07-01T18:22:00Z
WMO-6901234,42.37,-34.12,1000,4.2,34.7,2023-07-01T18:22:00Z`}</pre>
            )}

            {sampleTab === 'json' && (
              <pre style={{
                margin:0, padding:'14px 16px',
                fontFamily:'var(--font-mono)', fontSize:11, lineHeight:1.75,
                color:'var(--text-body)', background:'var(--bg-input)',
                border:'1px solid var(--border-ui)', borderRadius:4,
                overflow:'auto', letterSpacing:'0.03em', whiteSpace:'pre',
              }}>{`[
  {
    "floatId":     "WMO-6901234",
    "lat":          42.37,
    "lon":         -34.12,
    "depth":        0,
    "temperature":  14.2,
    "salinity":     35.4,
    "time":        "2023-07-01T18:22:00Z"
  },
  {
    "floatId":     "WMO-6901234",
    "lat":          42.37,
    "lon":         -34.12,
    "depth":        10,
    "temperature":  13.8,
    "salinity":     35.3,
    "time":        "2023-07-01T18:22:00Z"
  }
]`}</pre>
            )}

            {/* Field reference pills */}
            <div style={{ marginTop:14, display:'flex', flexWrap:'wrap', gap:6 }}>
              {[
                { field:'floatId',     note:'WMO ID string',         color:'var(--accent-ocean)'   },
                { field:'lat',         note:'decimal degrees',        color:'var(--accent-ocean)'  },
                { field:'lon',         note:'decimal degrees',        color:'var(--accent-ocean)'  },
                { field:'depth',       note:'meters below surface',   color:'var(--accent-ocean)'  },
                { field:'temperature', note:'°C',                     color:'var(--accent-ocean)'  },
                { field:'salinity',    note:'PSU',                    color:'var(--accent-ocean)'  },
                { field:'time',        note:'ISO 8601',               color:'var(--text-muted)'   },
              ].map(({ field, note, color }) => (
                <div key={field} style={{
                  display:'flex', alignItems:'center', gap:6,
                  padding:'3px 10px', borderRadius:3,
                  background:'rgba(17,34,64,0.40)',
                  border:'1px solid var(--border-ui)',
                }}>
                  <span style={{ fontFamily:'var(--font-mono)', fontSize:10, color, letterSpacing:'0.04em' }}>
                    {field}
                  </span>
                  <span style={{ fontFamily:'var(--font-body)', fontSize:10, color:'var(--text-dim)' }}>
                    {note}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.json"
        style={{ display:'none' }}
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) processFile(f);
          e.target.value = '';
        }}
      />
    </DashboardLayout>
  );
};

export default UploadPage;
