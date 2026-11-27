import { useEffect } from 'react';
import Head from 'next/head';

export default function Home() {
  useEffect(() => {
    const scripts = [
      '/data.js',
      '/charts.js',
      '/app.js',
      '/views1.js',
      '/views2.js',
      '/views3.js'
    ];

    let current = 0;
    function loadNext() {
      if (current >= scripts.length) {
        if (typeof window !== 'undefined' && typeof window.boot === 'function') {
          if (!document.getElementById('app')) {
            window.boot();
          }
        }
        return;
      }

      const src = scripts[current++];
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        loadNext();
        return;
      }

      const s = document.createElement('script');
      s.src = src;
      s.onload = loadNext;
      s.onerror = (err) => {
        console.error('Failed loading script:', src, err);
        loadNext();
      };
      document.body.appendChild(s);
    }

    loadNext();
  }, []);

  return (
    <>
      <Head>
        <title>EduNova School ERP · District Edition</title>
        <meta name="description" content="EduNova Next-Generation District Edition School ERP & SIS" />
        <link rel="stylesheet" href="/styles.css" />
      </Head>
      <div id="edunova-root" style={{ minHeight: '100vh' }}></div>
    </>
  );
}
