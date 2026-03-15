// ============================================================
// ARGO Float Mock Data
// ============================================================

export type FloatStatus = 'active' | 'warning' | 'error' | 'idle';

export interface ArgoFloat {
  id: string;
  name: string;
  lat: number;
  lon: number;
  status: FloatStatus;
  depth: number;         // current depth in meters
  temperature: number;  // °C at surface
  salinity: number;     // PSU
  pressure: number;     // dbar
  oxygen: number;       // µmol/kg
  battery: number;      // %
  lastSeen: string;     // ISO timestamp
  cycleNumber: number;
  program: string;
  country: string;
}

export interface ProfilePoint {
  depth: number;
  temperature: number;
  salinity: number;
  oxygen: number;
  pressure: number;
}

export interface TimeSeriesPoint {
  time: string;
  temperature: number;
  salinity: number;
  oxygen: number;
  depth: number;
  anomaly?: boolean;  // true on dates with detected temperature spikes
}

// ---- Fleet of 12 ARGO floats scattered across major ocean basins ----
export const ARGO_FLOATS: ArgoFloat[] = [
  {
    id: 'WMO-6901234',
    name: 'APEX-North Atlantic',
    lat: 42.37,
    lon: -34.12,
    status: 'active',
    depth: 0,
    temperature: 14.2,
    salinity: 35.4,
    pressure: 1.2,
    oxygen: 262,
    battery: 87,
    lastSeen: '2026-03-14T18:22:00Z',
    cycleNumber: 147,
    program: 'Euro-Argo',
    country: 'France',
  },
  {
    id: 'WMO-5904321',
    name: 'NAVIS-Labrador',
    lat: 57.8,
    lon: -52.4,
    status: 'warning',
    depth: 450,
    temperature: 3.1,
    salinity: 34.9,
    pressure: 452.3,
    oxygen: 318,
    battery: 34,
    lastSeen: '2026-03-14T12:10:00Z',
    cycleNumber: 89,
    program: 'Argo Canada',
    country: 'Canada',
  },
  {
    id: 'WMO-7901567',
    name: 'SOLO-Pacific Central',
    lat: 8.23,
    lon: -142.6,
    status: 'active',
    depth: 0,
    temperature: 28.7,
    salinity: 34.1,
    pressure: 0.8,
    oxygen: 205,
    battery: 73,
    lastSeen: '2026-03-14T17:55:00Z',
    cycleNumber: 204,
    program: 'US Argo',
    country: 'USA',
  },
  {
    id: 'WMO-4902876',
    name: 'APEX-Indian Ocean',
    lat: -18.6,
    lon: 72.3,
    status: 'active',
    depth: 1200,
    temperature: 4.8,
    salinity: 34.7,
    pressure: 1204.5,
    oxygen: 187,
    battery: 91,
    lastSeen: '2026-03-14T19:00:00Z',
    cycleNumber: 321,
    program: 'India-Argo',
    country: 'India',
  },
  {
    id: 'WMO-5906543',
    name: 'NAVIS-Southern Ocean',
    lat: -58.2,
    lon: 12.7,
    status: 'active',
    depth: 0,
    temperature: 1.3,
    salinity: 33.8,
    pressure: 1.0,
    oxygen: 355,
    battery: 62,
    lastSeen: '2026-03-14T16:30:00Z',
    cycleNumber: 67,
    program: 'Euro-Argo',
    country: 'Germany',
  },
  {
    id: 'WMO-3902011',
    name: 'PROVOR-Med Sea',
    lat: 38.4,
    lon: 18.9,
    status: 'active',
    depth: 600,
    temperature: 13.7,
    salinity: 38.6,
    pressure: 601.2,
    oxygen: 221,
    battery: 78,
    lastSeen: '2026-03-14T18:45:00Z',
    cycleNumber: 412,
    program: 'Euro-Argo',
    country: 'Italy',
  },
  {
    id: 'WMO-6903411',
    name: 'APEX-SE Pacific',
    lat: -33.1,
    lon: -90.5,
    status: 'error',
    depth: 2000,
    temperature: 2.1,
    salinity: 34.6,
    pressure: 2003.7,
    oxygen: 102,
    battery: 8,
    lastSeen: '2026-03-12T04:15:00Z',
    cycleNumber: 178,
    program: 'US Argo',
    country: 'USA',
  },
  {
    id: 'WMO-5901788',
    name: 'SOLO-Kuroshio',
    lat: 32.6,
    lon: 148.2,
    status: 'active',
    depth: 0,
    temperature: 22.4,
    salinity: 34.9,
    pressure: 0.9,
    oxygen: 234,
    battery: 55,
    lastSeen: '2026-03-14T19:10:00Z',
    cycleNumber: 293,
    program: 'JAMSTEC',
    country: 'Japan',
  },
  {
    id: 'WMO-7903199',
    name: 'APEX-Arabian Sea',
    lat: 17.8,
    lon: 62.4,
    status: 'active',
    depth: 800,
    temperature: 10.2,
    salinity: 36.1,
    pressure: 803.4,
    oxygen: 142,
    battery: 82,
    lastSeen: '2026-03-14T18:00:00Z',
    cycleNumber: 155,
    program: 'India-Argo',
    country: 'India',
  },
  {
    id: 'WMO-4904723',
    name: 'NAVIS-Benguela',
    lat: -24.5,
    lon: 7.2,
    status: 'idle',
    depth: 0,
    temperature: 18.1,
    salinity: 35.5,
    pressure: 0.7,
    oxygen: 278,
    battery: 48,
    lastSeen: '2026-03-13T22:00:00Z',
    cycleNumber: 44,
    program: 'Argo South Africa',
    country: 'South Africa',
  },
  {
    id: 'WMO-6902988',
    name: 'APEX-Weddell Sea',
    lat: -71.3,
    lon: -38.7,
    status: 'active',
    depth: 1800,
    temperature: -0.8,
    salinity: 34.4,
    pressure: 1801.6,
    oxygen: 390,
    battery: 67,
    lastSeen: '2026-03-14T15:20:00Z',
    cycleNumber: 132,
    program: 'US Argo',
    country: 'USA',
  },
  {
    id: 'WMO-5907654',
    name: 'PROVOR-Bay of Bengal',
    lat: 12.4,
    lon: 86.3,
    status: 'warning',
    depth: 350,
    temperature: 25.6,
    salinity: 33.2,
    pressure: 351.8,
    oxygen: 195,
    battery: 22,
    lastSeen: '2026-03-14T11:40:00Z',
    cycleNumber: 78,
    program: 'INCOIS',
    country: 'India',
  },
];

// ---- Generate depth profile for a float ----
// Temperature: 29°C surface → 4.5°C at 1000m following a realistic thermocline curve
// Salinity:    35.1 PSU surface ± 0.3 PSU with depth variation
export function generateProfile(floatId: string): ProfilePoint[] {
  const seed  = floatId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  // Signed noise in [-1, 1]
  const noise = (i: number) => Math.sin(seed * 0.01 + i * 1.37);

  const depths = [0, 10, 25, 50, 75, 100, 150, 200, 300, 500, 750, 1000];

  return depths.map((depth, i) => {
    // ── Temperature: piecewise thermocline ──────────────────────────
    // 0–50 m   : surface mixed layer, ~29°C, very gentle decrease
    // 50–400 m : thermocline, smoothstep from 27→8°C
    // 400–1000 m: deep water, linear from 8→4.5°C
    let baseTemp: number;
    if (depth <= 50) {
      baseTemp = 29.0 - depth * 0.04;                             // 29°C → 27°C
    } else if (depth <= 400) {
      const t = (depth - 50) / 350;
      const s = t * t * (3 - 2 * t);                             // smoothstep
      baseTemp = 27.0 - 19.0 * s;                                // 27°C → 8°C
    } else {
      baseTemp = 8.0 - (depth - 400) * (3.5 / 600);             // 8°C → 4.5°C
    }
    // Per-float noise, diminishes below thermocline
    const tempNoise  = noise(i) * Math.max(0.1, 1.2 * Math.exp(-depth / 280));
    const temperature = Math.round(Math.max(4.0, baseTemp + tempNoise) * 100) / 100;

    // ── Salinity: 35.1 PSU ± 0.3 PSU ───────────────────────────────
    // Slight salinity maximum ~150–250 m (common in Indian/Atlantic)
    const baseSal = 35.1 + 0.18 * Math.sin((depth / 1000) * Math.PI * 2.2);
    const salinity = Math.round(
      Math.max(34.7, Math.min(35.5, baseSal + noise(i + 10) * 0.12)) * 100
    ) / 100;

    // ── Oxygen: decreases below thermocline (oxygen minimum ~400 m) ─
    const oxygen = Math.round(
      Math.max(55, 285 - depth * 0.19 + noise(i + 20) * 22) * 10
    ) / 10;

    return {
      depth,
      temperature,
      salinity,
      oxygen,
      pressure: Math.round((depth * 1.004 + Math.abs(noise(i + 5)) * 1.5) * 10) / 10,
    };
  });
}

// ---- Generate 60-day surface time series  (Jul 1 – Aug 29, 2023) ----
// Temperature: sinusoidal 27.5–31.2°C with noise + 2 anomaly spikes
// Salinity:    34.8–35.4 PSU, anti-correlated with temperature
export function generateTimeSeries(floatId: string): TimeSeriesPoint[] {
  const seed = floatId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  // Deterministic quasi-random noise combining two incommensurate frequencies
  const noise = (i: number, scale: number) =>
    (Math.sin(seed * 0.03 + i * 0.61) + Math.sin(seed * 0.07 + i * 1.13)) * 0.5 * scale;

  // Per-float phase offset so different floats are not in phase
  const phase = (seed % 628) / 100;   // 0 – 2π

  // Hardcoded anomaly day-indices (same positions for every float)
  const ANOMALY_DAYS: Record<number, number> = { 12: +1.5, 38: -1.5 };

  return Array.from({ length: 60 }, (_, i) => {
    const date = new Date('2023-07-01T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + i);

    // ── Temperature: centre 29.35°C, sinusoidal period ~22 days, amplitude 1.85°C ──
    const baseTemp =
      29.35 +
      1.85 * Math.sin((2 * Math.PI * i) / 22 + phase) +
      noise(i, 0.38);                                       // ±0.38°C day-to-day noise

    const anomalyDelta = ANOMALY_DAYS[i] ?? 0;
    const temperature  = Math.round(
      Math.max(26.0, Math.min(33.0, baseTemp + anomalyDelta)) * 100,
    ) / 100;

    // ── Salinity: 35.1 PSU centre, anti-correlated with temperature ──
    const baseSal =
      35.1 -
      0.22 * Math.sin((2 * Math.PI * i) / 22 + phase) +   // anti-phase with temp
      noise(i + 30, 0.07);                                  // small independent noise
    const salinity = Math.round(
      Math.max(34.8, Math.min(35.4, baseSal)) * 100,
    ) / 100;

    return {
      time:        date.toISOString().split('T')[0],
      temperature,
      salinity,
      oxygen:      Math.round(Math.max(160, 220 + noise(i + 60, 28)) * 10) / 10,
      depth:       Math.round(Math.max(0, 480 + noise(i + 90, 380))),
      anomaly:     i in ANOMALY_DAYS,
    };
  });
}

// ---- Fleet summary stats ----
export function fleetStats(floats: ArgoFloat[]) {
  const active  = floats.filter(f => f.status === 'active').length;
  const warning = floats.filter(f => f.status === 'warning').length;
  const error   = floats.filter(f => f.status === 'error').length;
  const idle    = floats.filter(f => f.status === 'idle').length;
  const avgBattery = Math.round(floats.reduce((s, f) => s + f.battery, 0) / floats.length);
  const avgTemp    = (floats.reduce((s, f) => s + f.temperature, 0) / floats.length).toFixed(1);
  return { active, warning, error, idle, total: floats.length, avgBattery, avgTemp };
}
