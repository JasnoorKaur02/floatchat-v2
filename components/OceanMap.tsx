import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import React, { useState, useRef, useEffect } from 'react';

/* ----------------------------------------------------------------
   MAP RESIZER — calls invalidateSize() whenever the container
   changes dimensions, fixing Leaflet's static-size behaviour
   ---------------------------------------------------------------- */
function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(container);
    // also trigger once on mount in case container already has a size
    map.invalidateSize();
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/* ================================================================
   TYPES
   ================================================================ */
interface MapFloat {
  id:          string;
  name:        string;
  lat:         number;
  lon:         number;
  temperature: number;  // surface SST °C
  salinity:    number;  // PSU
  depth:       number;  // current depth m
  battery:     number;  // %
  lastSeen:    string;  // ISO timestamp
  region:      string;
}

/* ================================================================
   10 MOCK FLOATS — Arabian Sea & Bay of Bengal
   ================================================================ */
const MAP_FLOATS: MapFloat[] = [
  // ── Arabian Sea ─────────────────────────────────────────────────
  {
    id:          'WMO-6803012',
    name:        'APEX-Gulf of Oman',
    lat:         20.48, lon: 59.83,
    temperature: 26.4, salinity: 36.8, depth: 0,    battery: 89,
    lastSeen:    '2026-03-15T16:10:00Z',
    region:      'Arabian Sea',
  },
  {
    id:          'WMO-6803044',
    name:        'NAVIS-Arabian Central',
    lat:         15.30, lon: 64.15,
    temperature: 28.2, salinity: 36.1, depth: 550,  battery: 72,
    lastSeen:    '2026-03-15T10:20:00Z',
    region:      'Arabian Sea',
  },
  {
    id:          'WMO-6803078',
    name:        'SOLO-Lakshadweep',
    lat:         11.82, lon: 73.45,
    temperature: 29.6, salinity: 34.9, depth: 0,    battery: 64,
    lastSeen:    '2026-03-15T17:05:00Z',
    region:      'Arabian Sea',
  },
  {
    id:          'WMO-6803091',
    name:        'APEX-Arabian East',
    lat:         19.12, lon: 69.38,
    temperature: 27.5, salinity: 35.9, depth: 200,  battery: 81,
    lastSeen:    '2026-03-15T13:40:00Z',
    region:      'Arabian Sea',
  },
  {
    id:          'WMO-6803103',
    name:        'PROVOR-NE Arabian',
    lat:         23.55, lon: 61.27,
    temperature: 24.1, salinity: 36.5, depth: 1000, battery: 45,
    lastSeen:    '2026-03-14T12:00:00Z',  // >24h old → small ring
    region:      'Arabian Sea',
  },
  {
    id:          'WMO-6803117',
    name:        'NAVIS-Arabian West',
    lat:         13.05, lon: 56.72,
    temperature: 27.8, salinity: 36.0, depth: 0,    battery: 93,
    lastSeen:    '2026-03-15T15:30:00Z',
    region:      'Arabian Sea',
  },
  // ── Bay of Bengal ────────────────────────────────────────────────
  {
    id:          'WMO-6803134',
    name:        'APEX-Bay Southwest',
    lat:         12.43, lon: 82.82,
    temperature: 28.7, salinity: 33.4, depth: 0,    battery: 76,
    lastSeen:    '2026-03-15T14:50:00Z',
    region:      'Bay of Bengal',
  },
  {
    id:          'WMO-6803156',
    name:        'SOLO-Bay Central',
    lat:         16.88, lon: 87.31,
    temperature: 27.3, salinity: 33.8, depth: 450,  battery: 58,
    lastSeen:    '2026-03-15T06:15:00Z',  // ~12h → medium ring
    region:      'Bay of Bengal',
  },
  {
    id:          'WMO-6803172',
    name:        'NAVIS-Andaman Sea',
    lat:         10.24, lon: 93.08,
    temperature: 30.1, salinity: 33.1, depth: 0,    battery: 82,
    lastSeen:    '2026-03-15T16:45:00Z',
    region:      'Bay of Bengal',
  },
  {
    id:          'WMO-6803189',
    name:        'APEX-Bay North',
    lat:         20.75, lon: 89.17,
    temperature: 24.5, salinity: 34.1, depth: 750,  battery: 37,
    lastSeen:    '2026-03-14T06:00:00Z',  // >24h old → small ring
    region:      'Bay of Bengal',
  },
];

/* ================================================================
   HELPERS
   ================================================================ */

/** SST → color hex */
function sstHex(temp: number): string {
  if (temp < 25)   return '#378ADD';   // --accent-data  (blue)
  if (temp <= 28)  return '#5DCAA5';   // --accent-bio   (teal)
  return                 '#E8593C';    // --accent-alert (coral)
}

/** hours since lastSeen → marker diameter px */
function ringSize(lastSeen: string): number {
  const h = (Date.now() - new Date(lastSeen).getTime()) / 3_600_000;
  if (h < 6)  return 34;
  if (h < 24) return 24;
  return 16;
}

/** Build a Leaflet DivIcon with pulsing sonar ring */
function buildIcon(f: MapFloat): L.DivIcon {
  const sz    = ringSize(f.lastSeen);
  const half  = sz / 2;
  const color = sstHex(f.temperature);

  return L.divIcon({
    className:  '',   // suppress leaflet-div-icon default styles
    iconSize:   [sz, sz],
    iconAnchor: [half, half],
    html: `
      <div style="position:relative;width:${sz}px;height:${sz}px;">
        <!-- static ring -->
        <div style="
          position:absolute;inset:0;border-radius:50%;
          border:1.5px solid ${color};
          box-shadow:0 0 8px ${color}55;
        "></div>
        <!-- pulsing ring -->
        <div style="
          position:absolute;inset:0;border-radius:50%;
          border:1.5px solid ${color};
          animation:floatMarkerPing 2s ease-out infinite;
          transform-origin:50% 50%;
        "></div>
        <!-- center dot -->
        <div style="
          position:absolute;top:50%;left:50%;
          transform:translate(-50%,-50%);
          width:6px;height:6px;border-radius:50%;
          background:${color};
          box-shadow:0 0 8px ${color},0 0 18px ${color}66;
        "></div>
      </div>`,
  });
}

/* ================================================================
   MAP CLICK HANDLER  (deselects panel when clicking open water)
   ================================================================ */
function MapClickHandler({
  markerJustClicked,
  onDeselect,
}: {
  markerJustClicked: React.MutableRefObject<boolean>;
  onDeselect: () => void;
}) {
  useMapEvents({
    click: () => {
      if (!markerJustClicked.current) onDeselect();
    },
  });
  return null;
}

/* ================================================================
   LEGEND  (top-left overlay)
   ================================================================ */
function MapLegend({ count }: { count: number }) {
  return (
    <div
      className="panel"
      style={{
        position:      'absolute',
        top:           20,
        left:          20,
        zIndex:        1000,
        width:         196,
        borderRadius:  10,
        padding:       '14px 16px',
        pointerEvents: 'all',
      }}
    >
      {/* Header */}
      <div
        style={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          marginBottom:   12,
        }}
      >
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      8,
            letterSpacing: '0.18em',
            color:         'var(--text-muted)',
            textTransform: 'uppercase',
          }}
        >
          SST Scale
        </span>
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      9,
            letterSpacing: '0.06em',
            color:         'var(--accent-bio)',
            textShadow:    '0 0 6px rgba(93,202,165,0.5)',
          }}
        >
          {count} FLOATS
        </span>
      </div>

      {/* Gradient bar */}
      <div
        style={{
          height:       6,
          borderRadius: 3,
          background:   'linear-gradient(90deg, #378ADD 0%, #5DCAA5 50%, #E8593C 100%)',
          boxShadow:    '0 0 10px rgba(93,202,165,0.15)',
          marginBottom: 4,
        }}
      />
      <div
        style={{
          display:        'flex',
          justifyContent: 'space-between',
          marginBottom:   12,
        }}
      >
        {['20°C', '25°C', '30°C'].map((t, i) => (
          <span
            key={t}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize:   8,
              color:      i === 0 ? '#378ADD' : i === 1 ? '#5DCAA5' : '#E8593C',
            }}
          >
            {t}
          </span>
        ))}
      </div>

      {/* Category entries */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[
          { hex: '#378ADD', range: '< 25°C',    label: 'Cool' },
          { hex: '#5DCAA5', range: '25 – 28°C', label: 'Warm' },
          { hex: '#E8593C', range: '> 28°C',    label: 'Hot'  },
        ].map(({ hex, range, label }) => (
          <div key={range} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width:        8,
                height:       8,
                borderRadius: '50%',
                background:   hex,
                boxShadow:    `0 0 6px ${hex}`,
                flexShrink:   0,
              }}
            />
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize:   9,
                color:      'var(--text-muted)',
                flex:       1,
              }}
            >
              {range}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-dim)' }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Recency divider */}
      <div
        style={{
          borderTop:   '1px solid var(--bg-surface)',
          marginTop:   12,
          paddingTop:  12,
        }}
      >
        <span
          style={{
            fontFamily:    'var(--font-mono)',
            fontSize:      8,
            letterSpacing: '0.14em',
            color:         'var(--text-dim)',
            textTransform: 'uppercase',
            display:       'block',
            marginBottom:  8,
          }}
        >
          Ring Size = Recency
        </span>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
          {[
            { d: 24, label: '< 6h'  },
            { d: 17, label: '< 24h' },
            { d: 11, label: '> 24h' },
          ].map(({ d, label }) => (
            <div
              key={label}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}
            >
              <div
                style={{
                  width:        d,
                  height:       d,
                  borderRadius: '50%',
                  border:       '1.5px solid var(--text-muted)',
                }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize:   7,
                  color:      'var(--text-dim)',
                }}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   FLOAT DETAIL PANEL  (bottom-left overlay)
   ================================================================ */
function FloatPanel({ f, onClose }: { f: MapFloat; onClose: () => void }) {
  const color  = sstHex(f.temperature);
  const latStr = `${Math.abs(f.lat).toFixed(4)}° ${f.lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(f.lon).toFixed(4)}° ${f.lon >= 0 ? 'E' : 'W'}`;
  const date   = new Date(f.lastSeen)
    .toISOString()
    .replace('T', '  ')
    .substring(0, 19) + ' Z';

  const batColor =
    f.battery > 50 ? '#5DCAA5' : f.battery > 20 ? '#EF9F27' : '#E8593C';

  return (
    <div
      className="panel corner-bracket"
      style={{
        position:      'absolute',
        bottom:        20,
        left:          20,
        zIndex:        1000,
        width:         284,
        borderRadius:  10,
        overflow:      'hidden',
        pointerEvents: 'all',
      }}
    >
      {/* ── header ── */}
      <div
        style={{
          padding:      '14px 16px 11px',
          borderBottom: '1px solid var(--bg-surface)',
          display:      'flex',
          alignItems:   'flex-start',
          gap:          10,
        }}
      >
        {/* SST color dot */}
        <div
          style={{
            width:        10,
            height:       10,
            borderRadius: '50%',
            background:   color,
            boxShadow:    `0 0 10px ${color}`,
            marginTop:    3,
            flexShrink:   0,
          }}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      11,
              color:         'var(--accent-glow)',
              letterSpacing: '0.06em',
              marginBottom:  3,
            }}
          >
            {f.id}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-body)',
              fontSize:   13,
              color:      'var(--text-primary)',
              fontWeight: 400,
            }}
          >
            {f.name}
          </div>
          <div
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      8,
              letterSpacing: '0.12em',
              color:         'var(--text-dim)',
              marginTop:     3,
              textTransform: 'uppercase',
            }}
          >
            {f.region}
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            background:   'none',
            border:       'none',
            cursor:       'pointer',
            color:        'var(--text-dim)',
            lineHeight:   0,
            padding:      3,
            borderRadius: 4,
            flexShrink:   0,
            transition:   'color 120ms',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-muted)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-dim)')}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            style={{ width: 14, height: 14 }}
          >
            <line x1="18" y1="6"  x2="6"  y2="18" />
            <line x1="6"  y1="6"  x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* ── data rows ── */}
      <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 9 }}>

        {/* Position */}
        <PanelRow label="POSITION">
          <span
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      11,
              color:         'var(--text-primary)',
              letterSpacing: '0.03em',
            }}
          >
            {latStr}&ensp;{lonStr}
          </span>
        </PanelRow>

        {/* SST */}
        <PanelRow label="SST">
          <span
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      14,
              fontWeight:    500,
              color:         color,
              textShadow:    `0 0 10px ${color}99`,
              letterSpacing: '0.04em',
            }}
          >
            {f.temperature.toFixed(1)} °C
          </span>
        </PanelRow>

        {/* Salinity */}
        <PanelRow label="SALINITY">
          <span
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      11,
              color:         '#AFA9EC',
              letterSpacing: '0.04em',
            }}
          >
            {f.salinity.toFixed(2)} PSU
          </span>
        </PanelRow>

        {/* Depth */}
        <PanelRow label="DEPTH">
          <span
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      11,
              color:         'var(--text-muted)',
              letterSpacing: '0.04em',
            }}
          >
            {f.depth.toLocaleString()} m
          </span>
        </PanelRow>

        {/* Battery */}
        <PanelRow label="BATTERY">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div
              style={{
                width:        64,
                height:       4,
                background:   'rgba(93,202,165,0.10)',
                borderRadius: 2,
                overflow:     'hidden',
              }}
            >
              <div
                style={{
                  height:       '100%',
                  width:        `${f.battery}%`,
                  background:   batColor,
                  boxShadow:    `0 0 6px ${batColor}`,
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
              }}
            >
              {f.battery}%
            </span>
          </div>
        </PanelRow>

        {/* Last seen */}
        <PanelRow label="LAST SEEN">
          <span
            style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      10,
              color:         'var(--text-dim)',
              letterSpacing: '0.04em',
            }}
          >
            {date}
          </span>
        </PanelRow>
      </div>
    </div>
  );
}

function PanelRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <span
        style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      8,
          letterSpacing: '0.16em',
          color:         'var(--text-dim)',
          textTransform: 'uppercase',
          flexShrink:    0,
        }}
      >
        {label}
      </span>
      <div>{children}</div>
    </div>
  );
}

/* ================================================================
   MAIN COMPONENT
   ================================================================ */
export default function OceanMap() {
  const [selected, setSelected]     = useState<MapFloat | null>(null);
  const markerJustClicked           = useRef(false);

  return (
    <div
      style={{
        position:     'relative',
        width:        '100%',
        height:       '100%',
        borderRadius: 10,
        overflow:     'hidden',
        border:       '1px solid var(--bg-surface)',
      }}
    >
      <MapContainer
        center={[12.0, 72.0]}
        zoom={5}
        style={{ width: '100%', height: '100%' }}
        zoomControl={false}
        attributionControl
      >
        {/* ── Keep map sized to its container ── */}
        <MapResizer />

        {/* ── Dark tile layer ── */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank">CARTO</a>'
          subdomains="abcd"
          maxZoom={19}
        />

        {/* ── Deselect on open-water click ── */}
        <MapClickHandler
          markerJustClicked={markerJustClicked}
          onDeselect={() => setSelected(null)}
        />

        {/* ── Float markers ── */}
        {MAP_FLOATS.map(f => (
          <Marker
            key={f.id}
            position={[f.lat, f.lon]}
            icon={buildIcon(f)}
            eventHandlers={{
              click: () => {
                markerJustClicked.current = true;
                setSelected(f);
                setTimeout(() => { markerJustClicked.current = false; }, 50);
              },
            }}
          />
        ))}
      </MapContainer>

      {/* ── Overlays (outside MapContainer so they stay above Leaflet's z-index stack) ── */}
      <MapLegend count={MAP_FLOATS.length} />

      {selected && (
        <FloatPanel f={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
