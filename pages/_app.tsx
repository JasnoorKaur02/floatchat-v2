import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import '@/styles/globals.css';
import 'leaflet/dist/leaflet.css';

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<'idle' | 'exit' | 'enter'>('idle');

  useEffect(() => {
    let enterTimer: ReturnType<typeof setTimeout>;

    const onStart = () => {
      setPhase('exit');
    };
    const onComplete = () => {
      setPhase('enter');
      enterTimer = setTimeout(() => setPhase('idle'), 220);
    };

    router.events.on('routeChangeStart',    onStart);
    router.events.on('routeChangeComplete', onComplete);
    router.events.on('routeChangeError',    onComplete);

    return () => {
      router.events.off('routeChangeStart',    onStart);
      router.events.off('routeChangeComplete', onComplete);
      router.events.off('routeChangeError',    onComplete);
      clearTimeout(enterTimer);
    };
  }, [router]);

  const cls =
    phase === 'exit'  ? 'route-exit'  :
    phase === 'enter' ? 'route-enter' : '';

  return (
    <div className={cls} style={{ height: '100%' }}>
      <Component {...pageProps} />
    </div>
  );
}
