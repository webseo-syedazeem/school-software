import { useEffect } from 'react';
import Head from 'next/head';

// The ERP client is a set of plain scripts in /public. They are loaded in order and then
// mounted INSIDE #edunova-root (not appended to <body>), so the layout fills the viewport
// without an extra empty block underneath.
const SCRIPTS = ['/data.js', '/charts.js', '/app.js', '/views1.js', '/views2.js', '/views3.js'];

export default function Home() {
  useEffect(() => {
    let i = 0;
    const next = () => {
      if (i >= SCRIPTS.length) {
        if (typeof window.boot === 'function' && !document.getElementById('app') && !document.getElementById('login')) window.boot();
        return;
      }
      const src = SCRIPTS[i++];
      if (document.querySelector(`script[src="${src}"]`)) return next();
      const s = document.createElement('script');
      s.src = src;
      s.onload = next;
      s.onerror = () => {
        const root = document.getElementById('edunova-root');
        if (root) root.innerHTML = '<p style="padding:32px;font-family:sans-serif">Failed to load ' + src + '. Please refresh the page.</p>';
      };
      document.body.appendChild(s);
    };
    next();
  }, []);

  return (
    <>
      <Head>
        <title>EduNova School ERP</title>
        <meta name="description" content="EduNova School ERP and Student Information System" />
        <link rel="stylesheet" href="/styles.css" />
      </Head>
      <div id="edunova-root" />
    </>
  );
}
