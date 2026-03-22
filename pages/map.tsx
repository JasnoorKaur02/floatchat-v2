import type { NextPage } from 'next';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import DashboardLayout from '@/components/DashboardLayout';

/* ── Leaflet cannot run on the server — load dynamically ── */
const OceanMap = dynamic(() => import('@/components/OceanMap'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        flex:          1,
        display:       'flex',
        alignItems:    'center',
        justifyContent: 'center',
        gap:           12,
        color:         'var(--text-dim)',
        fontFamily:    'var(--font-mono)',
        fontSize:      10,
        letterSpacing: '0.14em',
      }}
    >
      {/* Sonar spinner */}
      <div
        className="animate-sonar-ping"
        style={{
          width:        16,
          height:       16,
          borderRadius: '50%',
          border:       '1px solid var(--accent-bio)',
          flexShrink:   0,
        }}
      />
      INITIALIZING MAP …
    </div>
  ),
});

const MapPage: NextPage = () => (
  <>
    <Head>
      <title>Ocean Map — FloatChat ARGO</title>
    </Head>

    <DashboardLayout title="Ocean Map">
      <div
        className="page-panels"
        style={{
          display:       'flex',
          flexDirection: 'column',
          padding:       '20px 24px 24px',
          gap:           14,
        }}
      >
        {/* ── Page header ── */}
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
            Float Positions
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
            Real-time ARGO float distribution · Indian Ocean sector
          </p>
        </div>

        {/* ── Map area (fills remaining height) ── */}
        <div style={{ width: '100%', height: 'calc(100vh - 120px)', minHeight: '500px', position: 'relative' }}>
          <OceanMap />
        </div>
      </div>
    </DashboardLayout>
  </>
);

export default MapPage;
