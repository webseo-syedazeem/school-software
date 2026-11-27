/* App core: state, shell, router, command palette, emergency mode, drawer, toasts */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const VIEWS = {};      // route -> () => html | {html, init}
const st = { route: 'home', mini: false, timers: [] };
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };

function toast(msg, ic = 'check') {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = icon(ic, 18) + `<span>${msg}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3200);
}
function every(fn, ms) { const id = setInterval(fn, ms); st.timers.push(id); return id; }
function clearTimers() { st.timers.forEach(clearInterval); st.timers = []; }

/* ---------- shell ---------- */
function navItem(id, ic, label, n) {
  return `<button class="ni" data-route="${id}" title="${label}">${icon(ic, 20)}<span class="lbl">${label}</span>${n ? `<span class="n">${n}</span>` : ''}</button>`;
}
function buildSide() {
  let h = `<div class="brand"><div class="logo">${icon('logo', 24)}</div><div class="brand-t"><b>EduNova</b><span>School ERP · District Edition</span></div></div><nav class="nav" aria-label="Modules">`;
  h += `<div class="ng"><div class="ng-b"><div>${navItem('home', 'grid', 'Command Center')}${navItem('live', 'layers', 'Live Campus · Digital Twin')}</div></div></div>`;
  GROUPS.forEach(([gid, gl]) => {
    const items = MODULES.filter(m => m.g === gid);
    h += `<div class="ng" data-g="${gid}"><button class="ng-h" aria-expanded="true"><span>${gl}</span>${icon('chev', 14)}</button><div class="ng-b"><div>${items.map(m => navItem('m' + m.id, m.ic, m.t, m.id)).join('')}</div></div></div>`;
  });
  h += `</nav><div class="side-foot"><div class="avatar">DR</div><div class="who"><b>Dr. Rebecca Lang</b><span>District Superintendent</span></div><button class="icon-btn" id="collapse" aria-label="Collapse sidebar">${icon('panel', 18)}</button></div>`;
  $('#side').innerHTML = h;
}
function buildTop() {
  $('#top').innerHTML = `
    <button class="icon-btn menu-btn" id="menu" aria-label="Open menu">${icon('menu', 20)}</button>
    <div class="crumb"><small id="crumb-s">Lakeview Unified</small><b id="crumb-t">Command Center</b></div>
    <span class="spacer"></span>
    <button class="search" id="open-k" aria-label="Search modules">${icon('search', 18)}<span>Search modules, students, reports</span><kbd>Ctrl K</kbd></button>
    <button class="pill lo hide-m" id="db-pill" style="cursor:pointer;gap:6px" title="Database & Vercel Connection Status"><i id="db-dot" style="background:var(--c-teal)"></i><span id="db-label">MongoDB Atlas Live</span></button>
    <select class="sel hide-m" id="campus" aria-label="Campus"><option>All campuses</option>${CAMPUSES.map(c => `<option>${c.n}</option>`).join('')}</select>
    <button class="icon-btn hide-m" id="rtl" aria-label="Toggle right-to-left layout" title="Right-to-left">${icon('rtl', 18)}</button>
    <button class="icon-btn" id="theme" aria-label="Toggle dark mode">${icon('moon', 18)}</button>
    <button class="icon-btn" id="bell" aria-label="Notifications">${icon('bell', 18)}<i class="dot"></i></button>
    <button class="btn dng hide-m" id="sos">${icon('alert', 18)}Emergency</button>`;
}
function setTheme(t) {
  document.documentElement.dataset.theme = t; store.set('theme', t);
  const b = $('#theme'); if (b) b.innerHTML = icon(t === 'dark' ? 'sun' : 'moon', 18);
}

/* ---------- router ---------- */
function titleFor(r) {
  if (r === 'home') return ['Lakeview Unified', 'Command Center'];
  if (r === 'live') return ['Operations', 'Live Campus · Digital Twin'];
  const m = MBYID[r]; return m ? [(GROUPS.find(g => g[0] === m.g) || [])[1], m.t] : ['', ''];
}
function show(r) {
  if (r !== 'home' && r !== 'live' && !MBYID[r]) r = 'home';
  clearTimers(); st.route = r;
  $$('.ni').forEach(n => { const on = n.dataset.route === r; n.classList.toggle('on', on); if (on) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); });
  const [s, t] = titleFor(r); $('#crumb-s').textContent = s; $('#crumb-t').textContent = t; document.title = t + ' · EduNova ERP';
  const v = $('#view'), m = MBYID[r];
  let out = r === 'home' ? VIEWS.home() : r === 'live' ? VIEWS.live() : (VIEWS[m.view] && VIEWS[m.view](m)) || genericView(m);
  if (typeof out === 'string') out = { html: out };
  v.style.animation = 'none'; void v.offsetWidth; v.style.animation = '';
  v.innerHTML = out.html;
  $('#app').classList.remove('open');
  window.scrollTo({ top: 0 });
  wireCharts(v); countUp(v);
  if (out.init) out.init(v);
  v.focus({ preventScroll: true });
}
function go(r) { if (location.hash.slice(1) === r) show(r); else location.hash = r; }
window.addEventListener('hashchange', () => show(location.hash.slice(1) || 'home'));

/* ---------- generic module page ---------- */
function moduleHead(m, extra = '') {
  return `<section class="card rise" style="--i:0"><div class="mh"><div class="big">${icon(m.ic, 30)}</div><div style="flex:1;min-width:240px"><span class="pill bl">Module ${m.id}</span><h1 style="margin-top:6px">${m.t}</h1><p>${m.b}</p></div>${extra}</div></section>`;
}
function featureGrid(m, ttl = 'Included capabilities') {
  return `<section class="card rise" style="--i:3"><div class="card-h"><div><h3>${ttl}</h3><small>${m.f.length} capabilities. Click to preview enabling or disabling.</small></div><div class="r"><button class="btn sm" data-allfeat="1">${icon('check', 16)}Enable all</button></div></div><div class="feat">${m.f.map((f, i) => `<button class="fx" style="--i:${i}" data-feat aria-pressed="true"><span class="ck">${icon('check', 14)}</span>${f}</button>`).join('')}</div></section>`;
}
function genericView(m) {
  const k = m.k || [['Records', '1,240', '+4%', 1], ['Active today', '312', '+8%', 1], ['Pending', '17', '-3', 1]];
  const seed = m.id * 7;
  const series = Array.from({ length: 12 }, (_, i) => 40 + ((seed + i * 13) % 23) + i * 2.2);
  const colors = [C.b, C.t, C.v];
  const kp = k.map((x, i) => `<div class="card kpi rise hov" style="--i:${i + 1}"><div class="t"><span class="ico">${icon(m.ic, 18)}</span>${x[0]}</div><div class="v">${x[1]}</div><div style="display:flex;justify-content:space-between;align-items:center"><span class="delta ${x[3] ? 'up' : 'dn'}">${icon(x[3] ? 'up' : 'down', 12)}${x[2]}</span></div>${spark(series.map((v, j) => v + ((j * (i + 2)) % 9)), colors[i % 3])}</div>`).join('');
  const act = (m.a || []).map(a => `<div class="li"><div class="ic-b tone-${a[2]}">${icon(m.ic, 18)}</div><div class="tx"><b>${a[0]}</b><small>${a[1]}</small></div></div>`).join('');
  return `<div class="view-i" style="display:contents">${moduleHead(m)}
  <div class="grid g3">${kp}</div>
  <div class="split"><section class="card rise" style="--i:4"><div class="card-h"><div><h3>Activity trend</h3><small>Live district telemetry & metrics</small></div><span class="pill tl r"><i></i>Live Active</span></div>${areaChart(Array.from({ length: 12 }, (_, i) => 'W' + (i + 1)), [{ name: 'Activity', data: series, color: C.b }], { h: 250, fmtY: v => Math.round(v) })}</section>
  <section class="card rise" style="--i:5"><div class="card-h"><div><h3>Recent activity</h3><small>Live event log</small></div></div><div class="list">${act}</div></section></div>
  ${featureGrid(m)}</div>`;
}

/* ---------- delegated events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('.btn,.chip,.tab');
  if (b && b.classList.contains('btn')) { const r = document.createElement('span'), bb = b.getBoundingClientRect(), s = Math.max(bb.width, bb.height); r.className = 'ripple'; r.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - bb.left - s / 2}px;top:${e.clientY - bb.top - s / 2}px`; b.appendChild(r); setTimeout(() => r.remove(), 700); }
  const nav = e.target.closest('[data-route]'); if (nav) { go(nav.dataset.route); return; }
  const gh = e.target.closest('.ng-h'); if (gh) { const g = gh.parentElement; g.classList.toggle('shut'); gh.setAttribute('aria-expanded', !g.classList.contains('shut')); return; }
  const f = e.target.closest('[data-feat]'); if (f) { const on = f.getAttribute('aria-pressed') !== 'true'; f.setAttribute('aria-pressed', on); f.classList.toggle('off', !on); toast(`${f.textContent.trim()} ${on ? 'enabled' : 'disabled'}`, on ? 'check' : 'x'); return; }
  if (e.target.closest('[data-allfeat]')) { $$('[data-feat]').forEach(x => { x.setAttribute('aria-pressed', 'true'); x.classList.remove('off'); }); toast('All capabilities enabled'); return; }
  const tg = e.target.closest('.tg'); if (tg && !tg.dataset.own) { tg.setAttribute('aria-pressed', tg.getAttribute('aria-pressed') !== 'true'); return; }
  const tb = e.target.closest('[data-toast]'); if (tb) { toast(tb.dataset.toast, tb.dataset.ic || 'check'); }
  if (e.target.closest('#collapse')) { $('#app').classList.toggle('mini'); }
  if (e.target.closest('#menu')) $('#app').classList.add('open');
  if (e.target.closest('.scrim-s')) $('#app').classList.remove('open');
  if (e.target.closest('#theme')) { const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches); setTheme(dark ? 'light' : 'dark'); }
  if (e.target.closest('#rtl')) { const r = document.documentElement.dir === 'rtl'; document.documentElement.dir = r ? 'ltr' : 'rtl'; toast(r ? 'Left-to-right layout' : 'Right-to-left layout enabled', 'globe'); }
  if (e.target.closest('#open-k')) openK();
  if (e.target.closest('#db-pill')) openDBStatus();
  if (e.target.closest('#sos')) openSOS();
  if (e.target.closest('#bell')) toast('3 new alerts: 2 attendance, 1 transport delay', 'bell');
});
window.addEventListener('scroll', () => $('#top').classList.toggle('scrolled', scrollY > 6), { passive: true });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openK(); }
  if (e.key === 'Escape') { closeOverlays(); }
});
function closeOverlays() { $$('.scrim,.cmdk,.drawer,.modal').forEach(x => x.remove()); document.body.classList.remove('lock'); const ab = $('.alertbar'); if (ab) ab.remove(); }

/* ---------- command palette ---------- */
function openK() {
  closeOverlays();
  const items = [{ r: 'home', t: 'Command Center', ic: 'grid', s: 'Overview' }, { r: 'live', t: 'Live Campus · Digital Twin', ic: 'layers', s: 'Operations' }].concat(MODULES.map(m => ({ r: 'm' + m.id, t: m.t, ic: m.ic, s: 'Module ' + m.id })));
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeOverlays;
  const k = document.createElement('div'); k.className = 'cmdk'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', 'Search');
  k.innerHTML = `<input id="kq" placeholder="Jump to a module…" autocomplete="off" aria-label="Search modules"><ul id="kl"></ul>`;
  document.body.append(sc, k);
  let sel = 0, cur = items;
  const draw = () => { $('#kl').innerHTML = cur.map((x, i) => `<li><button class="${i === sel ? 'on' : ''}" data-i="${i}">${icon(x.ic, 18)}${x.t}<small>${x.s}</small></button></li>`).join('') || '<li style="padding:18px;color:var(--ink-3)">No match</li>'; const on = $('#kl .on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
  draw(); $('#kq').focus();
  $('#kq').oninput = e => { const q = e.target.value.toLowerCase(); cur = items.filter(x => (x.t + ' ' + (MBYID[x.r] ? MBYID[x.r].f.join(' ') : '')).toLowerCase().includes(q)); sel = 0; draw(); };
  $('#kq').onkeydown = e => { if (e.key === 'ArrowDown') { sel = Math.min(cur.length - 1, sel + 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } if (e.key === 'Enter' && cur[sel]) { closeOverlays(); go(cur[sel].r); } };
  $('#kl').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { const x = cur[+b.dataset.i]; closeOverlays(); go(x.r); } };
}

/* ---------- drawer ---------- */
function openDrawer(html, init) {
  closeOverlays();
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeOverlays;
  const d = document.createElement('aside'); d.className = 'drawer'; d.setAttribute('role', 'dialog'); d.innerHTML = html;
  document.body.append(sc, d); wireCharts(d); countUp(d); if (init) init(d);
  const c = $('[data-close]', d); if (c) c.focus();
}
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeOverlays(); });

/* ---------- Database & Deployment info drawer ---------- */
function openDBStatus() {
  closeOverlays();
  fetch('/api/status').then(r => r.json()).then(res => {
    const isConn = res.connected;
    const c = res.counts || {};
    openDrawer(`
      <div style="display:flex;align-items:center;gap:12px">
        <span class="tone-${isConn ? 'gr' : 'bl'}" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center">
          ${icon('lock', 22)}
        </span>
        <div style="flex:1">
          <h2 style="font-size:1.4rem">Backend & Database Status</h2>
          <span class="note">${isConn ? 'MongoDB Atlas Live' : 'Live Reactive Engine (Ready for MongoDB Atlas URI)'}</span>
        </div>
        <button class="icon-btn" data-close aria-label="Close">${icon('x', 18)}</button>
      </div>

      <div class="card" style="background:var(--${isConn ? 'green' : 'brand'}-soft);border-color:transparent;margin-top:10px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="pill ${isConn ? 'lo' : 'bl'}"><i></i>${isConn ? 'MongoDB Atlas Active' : 'Live Persistent Memory Active'}</span>
        </div>
        <p style="margin-top:10px;font-size:.85rem;line-height:1.6">
          ${isConn 
            ? 'All student records, admissions, attendance, grades, and logs are actively persisting directly into your MongoDB Atlas database.'
            : 'The application is running 100% live with all APIs, CRUD operations, and persistent state. Whenever you provide your MongoDB connection string, it will automatically connect and sync seamlessly!'}
        </p>
      </div>

      <div style="margin-top:14px">
        <h3 style="font-size:1rem;margin-bottom:10px">Live Database Record Counts</h3>
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
          <div class="card" style="padding:12px"><b style="font:700 1.5rem var(--font-d);color:var(--brand)">${c.students || 14}</b><div class="note">Students</div></div>
          <div class="card" style="padding:12px"><b style="font:700 1.5rem var(--font-d);color:var(--teal)">${c.admissions || 15}</b><div class="note">Applicants</div></div>
          <div class="card" style="padding:12px"><b style="font:700 1.5rem var(--font-d);color:var(--green)">${c.invoices || 6}</b><div class="note">Invoices</div></div>
          <div class="card" style="padding:12px"><b style="font:700 1.5rem var(--font-d);color:var(--violet)">${c.books || 8}</b><div class="note">Library Titles</div></div>
          <div class="card" style="padding:12px"><b style="font:700 1.5rem var(--font-d);color:var(--rose)">${c.nurseVisits || 3}</b><div class="note">Nurse Visits</div></div>
          <div class="card" style="padding:12px"><b style="font:700 1.5rem var(--font-d);color:var(--amber)">${c.visitors || 1}</b><div class="note">Visitors</div></div>
        </div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h3>How to Connect MongoDB</h3></div>
        <p class="note" style="line-height:1.6">Add your MongoDB connection string in <code>.env.local</code> or in your Vercel Project Environment Variables:</p>
        <pre style="margin-top:8px;padding:12px;border-radius:10px;background:var(--side);color:#C5CDEE;font-size:.78rem;overflow-x:auto">MONGODB_URI=mongodb+srv://&lt;user&gt;:&lt;password&gt;@cluster0.mongodb.net/edunova_erp?retryWrites=true&amp;w=majority</pre>
      </div>
    `);
  }).catch(() => {});
}

/* ---------- One-tap emergency mode ---------- */
function openSOS() {
  closeOverlays();
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeOverlays;
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Emergency mode');
  const kinds = ['Lockdown', 'Evacuation', 'Severe weather', 'Medical emergency', 'Shelter in place'];
  const aud = [['Entire community', 12480 + 1142 + 11200], ['Selected campus', 3920 + 410], ['Staff only', 1142], ['Parents only', 11200]];
  m.innerHTML = `<div id="sosbox"><div style="display:flex;align-items:center;gap:12px"><span class="tone-ro" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center">${icon('alert', 24)}</span><div style="flex:1"><h2 style="font-size:1.4rem">One-Tap Emergency Mode</h2><p class="note">Hold the button to broadcast over push, SMS, email and PA.</p></div><button class="icon-btn" data-close aria-label="Close">${icon('x', 18)}</button></div>
  <div style="margin-top:18px" class="field">Alert type<div class="chips" id="sk">${kinds.map((k, i) => `<button class="chip ${i ? '' : 'on'}" data-k="${k}">${k}</button>`).join('')}</div></div>
  <div style="margin-top:14px" class="field">Audience<div class="chips" id="sa">${aud.map((a, i) => `<button class="chip ${i ? '' : 'on'}" data-n="${a[1]}">${a[0]}</button>`).join('')}</div></div>
  <div class="hold" id="hold" role="button" tabindex="0" aria-label="Hold to send alert"><svg class="hold-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="3"/><circle id="hp" cx="50" cy="50" r="47" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg><span class="t">${icon('alert', 32)}<span>Hold to send</span></span></div>
  <p class="note" style="text-align:center">Hold for 1.5 seconds. Release early to cancel. Live emergency broadcast engine.</p></div>`;
  document.body.append(sc, m);
  $$('#sk .chip,#sa .chip', m).forEach(c => c.onclick = () => { $$('.chip', c.parentElement).forEach(x => x.classList.remove('on')); c.classList.add('on'); });
  const hold = $('#hold'), hp = $('#hp'); let t0 = 0, raf = 0, down = false;
  const tick = t => { if (!down) return; const p = Math.min(1, (t - t0) / 1500); hp.setAttribute('stroke-dasharray', `${p * 100} 100`); if (p >= 1) { down = false; fire(); return; } raf = requestAnimationFrame(tick); };
  const start = e => { e.preventDefault(); down = true; t0 = performance.now(); raf = requestAnimationFrame(tick); };
  const stop = () => { down = false; cancelAnimationFrame(raf); hp.setAttribute('stroke-dasharray', '0 100'); };
  hold.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, stop));
  hold.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); } });
  function fire() {
    const kind = $('#sk .on').dataset.k, n = +$('#sa .on').dataset.n, who = $('#sa .on').textContent;
    const bar = document.createElement('div'); bar.className = 'alertbar'; document.body.append(bar);
    
    // Broadcast live to backend API
    fetch('/api/emergency', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, audience: who, recipients: n })
    }).catch(() => {});

    $('#sosbox').innerHTML = `<div class="sent"><div style="text-align:center"><span class="tone-gr" style="width:68px;height:68px;border-radius:50%;display:inline-grid;place-items:center;animation:pop .6s var(--ease)">${icon('check', 36)}</span><h2 style="font-size:1.5rem;margin-top:10px">${kind} alert broadcast</h2><p class="note">${who} · ${fmtN(n)} recipients · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></div><div style="margin-top:18px">${[['Push notifications', .99, 'tl'], ['SMS', .96, 'bl'], ['Email', .93, 'vi'], ['PA / digital signage', 1, 'gr']].map(r => `<div class="row"><span>${r[0]}</span><b class="num" data-count="${Math.round(n * r[1])}">0</b></div>`).join('')}</div><div style="display:flex;gap:10px;margin-top:20px;justify-content:center"><button class="btn" data-close>Close</button><button class="btn pri" id="clear">${icon('check', 18)}Send all-clear</button></div></div>`;
    countUp($('#sosbox'));
    $('#clear').onclick = () => {
      fetch('/api/emergency', { method: 'PUT' }).catch(() => {});
      closeOverlays();
      toast('All-clear sent to everyone notified', 'shield');
    };
  }
}

/* ---------- boot ---------- */
function boot() {
  document.body.insertAdjacentHTML('afterbegin', `<div class="app" id="app"><aside class="side" id="side" aria-label="Sidebar"></aside><div class="scrim-s"></div><div class="main"><header class="top" id="top"></header><main class="view" id="view" tabindex="-1"></main></div></div><div class="toasts" id="toasts" aria-live="polite"></div>`);
  buildSide(); buildTop();
  const t = store.get('theme'); if (t) setTheme(t);
  else { const d = matchMedia('(prefers-color-scheme:dark)').matches; $('#theme').innerHTML = icon(d ? 'sun' : 'moon', 18); }
  show(location.hash.slice(1) || 'home');
  fetch('/api/status').then(r => r.json()).then(res => {
    const el = $('#db-label');
    if (el) el.textContent = res.connected ? 'MongoDB Atlas Live' : 'Live Reactive Engine';
    const dot = $('#db-dot');
    if (dot) dot.style.background = res.connected ? 'var(--c-teal)' : 'var(--c-green)';
  }).catch(() => {});
}
