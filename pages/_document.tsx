import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="description" content="FloatChat — ARGO Oceanographic Data Visualization Dashboard" />

        {/* Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href={[
            'https://fonts.googleapis.com/css2?',
            'family=Orbitron:wght@300;400;600',
            '&family=JetBrains+Mono:wght@400;500',
            '&family=DM+Sans:wght@300;400;500',
            '&display=swap',
          ].join('')}
          rel="stylesheet"
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
