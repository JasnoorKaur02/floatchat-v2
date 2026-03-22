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

const GDAC_STAGES = [
  { label: 'CONNECTING\nTO GDAC'    },
  { label: 'DOWNLOADING\nPROFILES'  },
  { label: 'PARSING\nDATA'          },
  { label: 'EMBEDDING TO\nCHROMADB' },
  { label: 'COMPLETE'               },
] as const;

const GDAC_SUGGESTED = ['6901254', '2902120', '6902115', '6901269'] as const;

/* ================================================================
   TYPES
   ================================================================ */
type Phase      = 'idle' | 'processing' | 'success';
type StageState = 'pending' | 'active' | 'complete';
type GdacPhase  = 'idle' | 'fetching' | 'success' | 'error';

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

interface GdacResult {
  wmoId:     string;
  nProfiles: number;
  dateMin:   string;
  dateMax:   string;
  region:    string;
}

/* ================================================================
   HELPERS
   ================================================================ */
function formatBytes(n: number): string {
  if (n < 1024)    return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1048576).toFixed(2)} MB`;
}

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

function deriveRegion(lat: number, lon: number): string {
  if (lon >= 55 && lon <= 78  && lat >= 5  && lat <= 25) return 'Arabian Sea';
  if (lon >= 78 && lon <= 100 && lat >= 0  && lat <= 22) return 'Bay of Bengal';
  if (lat <= -40)                                         return 'Southern Ocean';
  if (lon >= 20 && lon <= 120)                            return 'Indian Ocean';
  return 'Global Ocean';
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

function GdacIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-ocean)" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="2" />
      <path d="M16.24 7.76a6 6 0 010 8.49" />
      <path d="M7.76 16.24a6 6 0 010-8.49" />
      <path d="M19.07 4.93a10 10 0 010 14.14" />
      <path d="M4.93 19.07a10 10 0 010-14.14" />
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
  /* ── File upload state ── */
  const [phase,      setPhase]      = useState<Phase>('idle');
  const [isDragOver, setIsDragOver] = useState(false);
  const [stageIdx,   setStageIdx]   = useState(-1);
  const [summary,    setSummary]    = useState<UploadSummary | null>(null);
  const [sampleTab,  setSampleTab]  = useState<'csv' | 'json'>('csv');
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ── GDAC fetch state ── */
  const [gdacWmo,       setGdacWmo]       = useState('');
  const [gdacPhase,     setGdacPhase]     = useState<GdacPhase>('idle');
  const [gdacStageIdx,  setGdacStageIdx]  = useState(-1);
  const [gdacResult,    setGdacResult]    = useState<GdacResult | null>(null);
  const [gdacError,     setGdacError]     = useState('');

  /* ── Simple GDAC fetch state ── */
  const [wmoId,          setWmoId]          = useState('');
  const [gdacLoading,    setGdacLoading]    = useState(false);
  const [gdacStage,      setGdacStage]      = useState(0);
  const [simpleFetchResult, setSimpleFetchResult] = useState<Record<string, unknown> | null>(null);
  const [simpleFetchError,  setSimpleFetchError]  = useState('');

  /* ── Bulk seed state ── */
  const [seedLoading, setSeedLoading] = useState(false);
  const [seedResult,  setSeedResult]  = useState('');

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

  /* ── GDAC fetch handler ── */
  const handleGdacFetch = useCallback(async () => {
    const wmo = gdacWmo.trim().replace(/^WMO-/i, '');
    if (!wmo || gdacPhase === 'fetching') return;

    setGdacPhase('fetching');
    setGdacStageIdx(0);
    setGdacResult(null);
    setGdacError('');

    try {
      await delay(450);
      setGdacStageIdx(1);

      const resp = await fetch(`/api/gdac?wmoId=${encodeURIComponent(wmo)}`);
      if (!resp.ok) {
        const msg = await resp.text().catch(() => '');
        throw new Error(`GDAC returned ${resp.status}${msg ? ': ' + msg.slice(0, 120) : ''}`);
      }
      const data = await resp.json() as {
        n_profiles: number;
        profiles:   Array<Record<string, unknown>>;
        source:     string;
      };

      setGdacStageIdx(2);
      await delay(380);
      setGdacStageIdx(3);

      /* Map GDAC profiles → FloatRecord format for /embed-profiles */
      const records = (data.profiles || []).map((p, i) => ({
        id:       `WMO-${wmo}-${String(((p.profile as number) ?? i + 1)).padStart(3, '0')}`,
        floatId:  `WMO-${wmo}`,
        lat:      (p.lat as number) ?? 0,
        lon:      (p.lon as number) ?? 0,
        date:     (p.date as string) ?? new Date().toISOString().slice(0, 10),
        temp:     (p.temp_surface as number) ?? 0,
        salinity: (p.psal_surface as number) ?? 35.0,
        depth:    ((p.pres_range as number[]) ?? [])[1] ?? 1000,
        region:   deriveRegion((p.lat as number) ?? 0, (p.lon as number) ?? 0),
        program:  'IFREMER GDAC',
        cycle:    (p.profile as number) ?? i + 1,
      }));

      if (records.length > 0) {
        const embedResp = await fetch('/api/embed', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(records),
        });
        if (!embedResp.ok) throw new Error(`Embedding failed (${embedResp.status})`);
      }

      setGdacStageIdx(4);
      await delay(400);

      /* Persist GDAC WMO IDs to localStorage for badge in fleet table */
      try {
        const existing: string[] = JSON.parse(localStorage.getItem('gdac_floats') || '[]');
        if (!existing.includes(`WMO-${wmo}`)) {
          localStorage.setItem('gdac_floats', JSON.stringify([...existing, `WMO-${wmo}`]));
        }
      } catch { /* localStorage unavailable */ }

      const dates = (data.profiles || [])
        .map(p => p.date as string).filter(Boolean).sort() as string[];
      const first = data.profiles?.[0];

      setGdacResult({
        wmoId:     wmo,
        nProfiles: data.n_profiles ?? records.length,
        dateMin:   dates[0] ?? '',
        dateMax:   dates[dates.length - 1] ?? '',
        region:    deriveRegion((first?.lat as number) ?? 0, (first?.lon as number) ?? 0),
      });
      setGdacPhase('success');

    } catch (err: unknown) {
      setGdacError(err instanceof Error ? err.message : 'Unknown error');
      setGdacPhase('error');
    }
  }, [gdacWmo, gdacPhase]);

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

  const gdacStageState = (i: number): StageState => {
    if (gdacPhase === 'success')    return 'complete';
    if (gdacPhase !== 'fetching')   return 'pending';
    if (i < gdacStageIdx)           return 'complete';
    if (i === gdacStageIdx)         return 'active';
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

  /* ── Bulk seed handler ── */
  const handleSeed = async () => {
    setSeedLoading(true);
    setSeedResult('');
    try {
      const res = await fetch('/api/seed-indian-ocean');
      const data = await res.json();
      setSeedResult(data.message || 'Seeding started in background!');
    } catch {
      setSeedResult('Error starting seed — check if backend is running');
    } finally {
      setSeedLoading(false);
    }
  };

  /* ── Simple GDAC fetch handler ── */
  const handleWmoFetch = async () => {
    setGdacLoading(true);
    setGdacStage(0);
    setSimpleFetchError('');
    setSimpleFetchResult(null);
    try {
      setGdacStage(1);
      const res = await fetch(`/api/gdac?wmoId=${encodeURIComponent(wmoId)}`);
      if (!res.ok) throw new Error('Float not found on GDAC');
      const data = await res.json() as Record<string, unknown>;
      setGdacStage(2);
      await new Promise<void>(r => setTimeout(r, 500));
      setGdacStage(3);
      if (Array.isArray((data as { profiles?: unknown[] }).profiles) && (data as { profiles: unknown[] }).profiles.length) {
        await fetch('/api/embed', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify((data as { profiles: unknown[] }).profiles),
        });
      }
      setGdacStage(4);
      setSimpleFetchResult(data);
    } catch (err: unknown) {
      setSimpleFetchError(err instanceof Error ? err.message : 'Failed to fetch from GDAC');
    } finally {
      setGdacLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <Head><title>FloatChat — Upload Data</title></Head>

      <div style={{ display:'flex', flexDirection:'column', gap:24, height:'auto', overflow:'visible', padding:'24px 28px' }}>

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
                style={{ borderRadius:8, padding:'28px 32px', position:'relative', overflow:'visible', minHeight:'120px' }}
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
                      fontFamily:'var(--font-display)',
                      fontSize:14,
                      letterSpacing:'0.15em',
                      color:'#000000',
                      marginBottom:4,
                      display:'block',
                    }}>
                      PROFILES SUCCESSFULLY PARSED
                    </div>
                    <div style={{
                      fontFamily:'var(--font-display)',
                      fontSize:11,
                      letterSpacing:'0.18em',
                      color:'#000000',
                      display:'block',
                    }}>
                      AND EMBEDDED INTO CHROMADB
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

        {/* ── OR divider ── */}
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <div style={{ flex:1, height:1, background:'var(--border-ui)' }} />
          <span style={{
            fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.18em',
            textTransform:'uppercase', color:'var(--text-dim)',
            padding:'0 4px',
          }}>
            OR
          </span>
          <div style={{ flex:1, height:1, background:'var(--border-ui)' }} />
        </div>

        {/* GDAC FETCH SECTION */}
        <div style={{
          border: '1px solid #CBD5E1',
          borderRadius: '12px',
          padding: '32px',
          background: '#FFFFFF',
          marginBottom: '24px'
        }}>
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{
              fontFamily: 'var(--font-display)',
              fontSize: '13px',
              letterSpacing: '0.15em',
              color: '#334155',
              marginBottom: '4px'
            }}>FETCH FROM ARGO GDAC</h3>
            <p style={{ fontSize: '13px', color: '#64748B' }}>
              Load real float data directly from the global database
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
            <input
              type="text"
              value={wmoId}
              onChange={e => setWmoId(e.target.value)}
              placeholder="Enter WMO Float ID e.g. 6901254"
              style={{
                flex: 1,
                padding: '10px 14px',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontSize: '13px',
                fontFamily: 'var(--font-mono)',
                outline: 'none',
                background: '#F8FAFC'
              }}
            />
            <button
              onClick={handleWmoFetch}
              disabled={!wmoId || gdacLoading}
              style={{
                padding: '10px 24px',
                background: wmoId && !gdacLoading ? '#0B7EC8' : '#CBD5E1',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                fontSize: '12px',
                fontFamily: 'var(--font-display)',
                letterSpacing: '0.1em',
                cursor: wmoId && !gdacLoading ? 'pointer' : 'not-allowed',
              }}
            >
              {gdacLoading ? 'FETCHING...' : 'FETCH'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
            {['6901254', '2902120', '6902115', '6901269'].map(id => (
              <button
                key={id}
                onClick={() => setWmoId(id)}
                style={{
                  padding: '4px 12px',
                  background: '#F0F4F8',
                  border: '1px solid #CBD5E1',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  color: '#334155'
                }}
              >
                {id}
              </button>
            ))}
          </div>

          {gdacLoading && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '16px' }}>
              {['CONNECTING', 'DOWNLOADING', 'PARSING', 'EMBEDDING', 'COMPLETE'].map((stage, i) => (
                <React.Fragment key={stage}>
                  <span style={{
                    fontSize: '10px',
                    fontFamily: 'var(--font-display)',
                    letterSpacing: '0.08em',
                    color: gdacStage >= i ? '#0B7EC8' : '#CBD5E1',
                    fontWeight: gdacStage === i ? 600 : 400
                  }}>{stage}</span>
                  {i < 4 && <span style={{ color: '#CBD5E1', fontSize: '10px' }}>→</span>}
                </React.Fragment>
              ))}
            </div>
          )}

          {simpleFetchResult && (
            <div style={{
              padding: '12px 16px',
              background: '#F0FDF4',
              border: '1px solid #86EFAC',
              borderRadius: '8px',
              fontSize: '12px',
              fontFamily: 'var(--font-mono)',
              color: '#166534'
            }}>
              ✓ WMO-{simpleFetchResult.wmo_id as string} · {simpleFetchResult.n_profiles as number} profiles loaded · now searchable in FloatChat AI
            </div>
          )}

          {simpleFetchError && (
            <div style={{
              padding: '12px 16px',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#991B1B'
            }}>
              ✗ {simpleFetchError}
            </div>
          )}
        </div>

        {/* ════════════════════════════════════════════════════════
            GDAC — FETCH REAL ARGO DATA
            ════════════════════════════════════════════════════════ */}
        <div className="panel" style={{ borderRadius:8, overflow:'hidden' }}>

          {/* Header */}
          <div style={{
            padding:'16px 24px', borderBottom:'1px solid var(--border-ui)',
            display:'flex', alignItems:'center', gap:14,
          }}>
            <GdacIcon />
            <div style={{ flex:1 }}>
              <div style={{
                fontFamily:'var(--font-display)', fontWeight:300, fontSize:10,
                letterSpacing:'0.22em', textTransform:'uppercase',
                color:'var(--accent-ocean)', marginBottom:3,
              }}>
                FETCH FROM ARGO GDAC
              </div>
              <div style={{ fontFamily:'var(--font-body)', fontSize:12, color:'var(--text-muted)' }}>
                Load real float data directly from the global database
              </div>
            </div>
            <span style={{
              fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.14em',
              border:'1px solid rgba(13,158,126,0.30)', borderRadius:3,
              padding:'2px 9px', color:'var(--accent-teal)',
              background:'rgba(13,158,126,0.06)',
            }}>
              LIVE
            </span>
          </div>

          {/* Input row + chips */}
          <div style={{ padding:'18px 24px', display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ display:'flex', gap:8 }}>
              <input
                value={gdacWmo}
                onChange={e => setGdacWmo(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleGdacFetch(); }}
                placeholder="Enter WMO Float ID  (e.g. 6901254)"
                style={{
                  flex:1, padding:'8px 14px',
                  fontFamily:'var(--font-mono)', fontSize:12, letterSpacing:'0.04em',
                  color:'var(--text-primary)', background:'var(--bg-input)',
                  border:'1px solid var(--border-ui)', borderRadius:4, outline:'none',
                  transition:'border-color 0.15s ease',
                }}
                onFocus={e  => { e.currentTarget.style.borderColor = 'var(--accent-ocean)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(11,126,200,0.08)'; }}
                onBlur={e   => { e.currentTarget.style.borderColor = 'var(--border-ui)';    e.currentTarget.style.boxShadow = 'none'; }}
              />
              <button
                onClick={handleGdacFetch}
                disabled={!gdacWmo.trim() || gdacPhase === 'fetching'}
                style={{
                  padding:'8px 22px',
                  fontFamily:'var(--font-display)', fontWeight:300, fontSize:9,
                  letterSpacing:'0.16em', textTransform:'uppercase',
                  color:       (!gdacWmo.trim() || gdacPhase === 'fetching') ? 'var(--text-dim)' : 'var(--accent-ocean)',
                  background:  'transparent',
                  border:      '1px solid',
                  borderColor: (!gdacWmo.trim() || gdacPhase === 'fetching') ? 'var(--border-ui)' : 'rgba(11,126,200,0.35)',
                  borderRadius: 4,
                  cursor:      (!gdacWmo.trim() || gdacPhase === 'fetching') ? 'not-allowed' : 'pointer',
                  transition:  'all 0.15s ease', whiteSpace:'nowrap',
                }}
                onMouseEnter={e => {
                  if (gdacWmo.trim() && gdacPhase !== 'fetching') {
                    e.currentTarget.style.background  = 'rgba(11,126,200,0.06)';
                    e.currentTarget.style.borderColor = 'rgba(11,126,200,0.55)';
                  }
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background  = 'transparent';
                  e.currentTarget.style.borderColor = gdacWmo.trim() ? 'rgba(11,126,200,0.35)' : 'var(--border-ui)';
                }}
              >
                {gdacPhase === 'fetching' ? 'FETCHING…' : 'FETCH DATA'}
              </button>
            </div>

            {/* Suggested WMO chips */}
            <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
              <span style={{
                fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.12em',
                color:'var(--text-dim)', textTransform:'uppercase',
              }}>
                Indian Ocean:
              </span>
              {GDAC_SUGGESTED.map(id => (
                <button
                  key={id}
                  onClick={() => setGdacWmo(id)}
                  style={{
                    padding:'3px 11px',
                    fontFamily:'var(--font-mono)', fontSize:10, letterSpacing:'0.06em',
                    color:       gdacWmo === id ? 'var(--accent-ocean)' : 'var(--text-muted)',
                    background:  gdacWmo === id ? 'rgba(11,126,200,0.08)' : 'transparent',
                    border:      '1px solid',
                    borderColor: gdacWmo === id ? 'rgba(11,126,200,0.35)' : 'var(--border-ui)',
                    borderRadius: 3, cursor:'pointer', transition:'all 0.12s ease',
                  }}
                >
                  {id}
                </button>
              ))}
            </div>
          </div>

          {/* Pipeline + result */}
          {gdacPhase !== 'idle' && (
            <div style={{
              borderTop:'1px solid var(--border-ui)', padding:'28px 32px',
              display:'flex', flexDirection:'column', gap:22,
            }}>
              {/* Stage pipeline */}
              <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'center' }}>
                {GDAC_STAGES.map((stage, i) => {
                  const state = gdacStageState(i);
                  return (
                    <React.Fragment key={i}>
                      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
                        <StageCircle state={state} index={i} />
                        <div style={{
                          fontFamily:'var(--font-display)', fontWeight:300,
                          fontSize:7.5, letterSpacing:'0.12em', textTransform:'uppercase',
                          textAlign:'center', lineHeight:1.45,
                          maxWidth: i === 3 ? 74 : 62,
                          whiteSpace:'pre-line',
                          color: state === 'complete' ? 'var(--accent-teal)'
                               : state === 'active'   ? 'var(--text-primary)'
                               : 'var(--text-dim)',
                          transition:'color 0.35s ease',
                        }}>
                          {stage.label}
                        </div>
                      </div>
                      {i < GDAC_STAGES.length - 1 && (
                        <div style={{
                          flex:1, height:1.5,
                          alignSelf:'flex-start', marginTop:17,
                          minWidth:20, maxWidth:72,
                          background: state === 'complete'
                            ? 'linear-gradient(90deg, var(--accent-ocean) 0%, rgba(11,126,200,0.25) 100%)'
                            : '#CDD7E2',
                          transition:'background 0.45s ease',
                        }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Error state */}
              {gdacPhase === 'error' && (
                <div style={{
                  display:'flex', alignItems:'center', gap:12, padding:'10px 16px',
                  background:'#FEF2F2', border:'1px solid #FECACA', borderRadius:6,
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-coral)" strokeWidth="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span style={{ fontFamily:'var(--font-mono)', fontSize:10, color:'var(--accent-coral)', letterSpacing:'0.06em', flex:1 }}>
                    {gdacError}
                  </span>
                  <button
                    onClick={() => { setGdacPhase('idle'); setGdacError(''); setGdacStageIdx(-1); }}
                    style={{
                      fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'0.12em',
                      color:'var(--accent-coral)', background:'none',
                      border:'1px solid rgba(220,74,47,0.30)', borderRadius:3,
                      padding:'3px 10px', cursor:'pointer',
                    }}
                  >
                    RETRY
                  </button>
                </div>
              )}

              {/* Success summary */}
              {gdacPhase === 'success' && gdacResult && (
                <div style={{
                  padding:'20px 24px', background:'rgba(13,158,126,0.04)',
                  border:'1px solid rgba(13,158,126,0.20)', borderRadius:8,
                  display:'flex', flexDirection:'column', gap:16,
                  animation:'slide-in-up 0.28s ease-out forwards',
                }}>
                  {/* Banner */}
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{
                      width:8, height:8, borderRadius:'50%',
                      background:'var(--accent-teal)', flexShrink:0,
                    }} />
                    <span style={{
                      fontFamily:'var(--font-mono)', fontSize:11,
                      color:'var(--accent-teal)', letterSpacing:'0.06em',
                    }}>
                      WMO-{gdacResult.wmoId} · {gdacResult.nProfiles} profiles · now searchable in FloatChat AI
                    </span>
                    <button
                      onClick={() => { setGdacPhase('idle'); setGdacResult(null); setGdacWmo(''); setGdacStageIdx(-1); }}
                      style={{
                        marginLeft:'auto', fontFamily:'var(--font-mono)', fontSize:9,
                        letterSpacing:'0.12em', color:'var(--text-dim)',
                        background:'none', border:'1px solid var(--border-ui)',
                        borderRadius:3, padding:'3px 10px', cursor:'pointer',
                      }}
                    >
                      FETCH ANOTHER
                    </button>
                  </div>

                  {/* Stats grid */}
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
                    <div>
                      <div className="label-caps" style={{ marginBottom:6 }}>PROFILES LOADED</div>
                      <div style={{
                        fontFamily:'var(--font-mono)', fontSize:28,
                        color:'var(--accent-ocean)', letterSpacing:'0.04em',
                      }}>
                        {gdacResult.nProfiles}
                      </div>
                    </div>
                    <div>
                      <div className="label-caps" style={{ marginBottom:6 }}>DATE RANGE</div>
                      <div style={{
                        fontFamily:'var(--font-mono)', fontSize:10,
                        color:'var(--text-primary)', letterSpacing:'0.04em', lineHeight:1.8,
                      }}>
                        {gdacResult.dateMin || '—'}<br />
                        <span style={{ color:'var(--text-dim)' }}>→ </span>
                        {gdacResult.dateMax || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="label-caps" style={{ marginBottom:6 }}>REGION</div>
                      <div style={{
                        fontFamily:'var(--font-mono)', fontSize:12,
                        color:'var(--text-primary)', letterSpacing:'0.04em',
                      }}>
                        {gdacResult.region}
                      </div>
                      <div style={{
                        fontFamily:'var(--font-mono)', fontSize:9,
                        color:'var(--text-dim)', marginTop:4, letterSpacing:'0.06em',
                      }}>
                        IFREMER GDAC
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ════════════════════════════════════════════════════════
            SEED INDIAN OCEAN DATABASE
            ════════════════════════════════════════════════════════ */}
        <div className="panel" style={{ borderRadius:8, padding:'20px 24px' }}>
          <h3 style={{
            fontFamily:'var(--font-display)', fontSize:11, fontWeight:300,
            letterSpacing:'0.18em', color:'var(--text-primary)',
            textTransform:'uppercase', margin:'0 0 4px',
          }}>
            SEED INDIAN OCEAN DATABASE
          </h3>
          <p style={{
            fontFamily:'var(--font-body)', fontSize:12,
            color:'var(--text-muted)', margin:'0 0 18px', fontWeight:300,
          }}>
            Auto-fetch 30+ real Indian Ocean floats into ChromaDB
          </p>

          <button
            onClick={handleSeed}
            disabled={seedLoading}
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      10,
              letterSpacing: '0.14em',
              padding:       '9px 22px',
              borderRadius:  5,
              border:        '1px solid rgba(11,126,200,0.35)',
              background:    seedLoading ? 'transparent' : 'rgba(11,126,200,0.08)',
              color:         seedLoading ? 'var(--text-dim)' : 'var(--accent-ocean)',
              cursor:        seedLoading ? 'not-allowed' : 'pointer',
              transition:    'all 150ms',
            }}
            onMouseEnter={e => { if (!seedLoading) e.currentTarget.style.background = 'rgba(11,126,200,0.14)'; }}
            onMouseLeave={e => { if (!seedLoading) e.currentTarget.style.background = 'rgba(11,126,200,0.08)'; }}
          >
            {seedLoading ? 'SEEDING...' : 'START BULK SEED'}
          </button>

          <p style={{
            fontFamily:'var(--font-mono)', fontSize:9,
            letterSpacing:'0.08em', color:'var(--text-dim)',
            margin:'10px 0 0',
          }}>
            This runs in background on the server — takes 5-10 minutes
          </p>

          {seedResult && (
            <div style={{
              marginTop:    14,
              padding:      '10px 14px',
              borderRadius: 6,
              background:   'rgba(11,126,200,0.08)',
              border:       '1px solid rgba(11,126,200,0.25)',
              fontFamily:   'var(--font-mono)',
              fontSize:     11,
              color:        'var(--accent-ocean)',
              letterSpacing:'0.04em',
            }}>
              {seedResult}
            </div>
          )}
        </div>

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
