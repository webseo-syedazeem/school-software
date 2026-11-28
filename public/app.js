/* App core: state, API client, shell, router, forms, settings, command palette, emergency mode, drawers, toasts */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const VIEWS = {};      // route -> (module) => html | {html, init}
const st = { route: 'home', timers: [], campus: '', settings: {}, counts: {}, connected: null, auth: { required: false, authed: true } };
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };

/* ---------- formatting ---------- */
const localISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const fmtDate = s => { if (!s) return '—'; const d = new Date(s.length === 10 ? s + 'T00:00:00' : s); return isNaN(d) ? esc(s) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
const fmtTime = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
function ago(s) {
  const d = new Date(s); if (isNaN(d)) return '';
  const m = Math.round((Date.now() - d) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
  const dd = Math.round(h / 24); return dd < 7 ? dd + ' d ago' : fmtDate(s);
}
function money(v) {
  const cur = ((st.settings.institution || {}).currency || 'USD').toUpperCase();
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Number(v) || 0); }
  catch (e) { return cur + ' ' + Math.round(Number(v) || 0).toLocaleString(); }
}
const pctTxt = v => v == null ? '—' : v + '%';
const gpaTxt = v => v == null ? '—' : Number(v).toFixed(2);

/* ---------- API client ---------- */
const API = {
  async req(method, url, body) {
    let r;
    try { r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' }); }
    catch (e) { throw new Error('Network error: the server could not be reached'); }
    if (r.status === 401 && !url.startsWith('/api/auth')) { showLogin(); throw new Error('Please sign in'); }
    const j = await r.json().catch(() => ({ success: false, error: 'Unexpected server response (' + r.status + ')' }));
    if (!r.ok || !j.success) throw new Error(j.error || ('Request failed (' + r.status + ')'));
    return j;
  },
  async list(col, params = {}) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, v); });
    return (await API.req('GET', `/api/data/${col}${q.toString() ? '?' + q : ''}`)).data;
  },
  async get(col, id) { return (await API.req('GET', `/api/data/${col}?id=${encodeURIComponent(id)}`)).data; },
  async create(col, doc) { const d = (await API.req('POST', `/api/data/${col}`, doc)).data; bumpCount(col, 1); return d; },
  async update(col, id, patch) { return (await API.req('PUT', `/api/data/${col}?id=${encodeURIComponent(id)}`, patch)).data; },
  async remove(col, id) { await API.req('DELETE', `/api/data/${col}?id=${encodeURIComponent(id)}`); bumpCount(col, -1); },
  async students() { return API.list('students', { enrich: 1, campus: st.campus }); },
  async dashboard() { return API.req('GET', `/api/dashboard?today=${localISO()}${st.campus ? '&campus=' + encodeURIComponent(st.campus) : ''}`); },
  async saveSettings(patch) { st.settings = (await API.req('PUT', '/api/settings', patch)).data; return st.settings; }
};
const qrImg = (text, size = 84) => `<img class="qr" width="${size}" height="${size}" alt="QR code" src="/api/qr?text=${encodeURIComponent(text)}">`;

/* ---------- feedback ---------- */
function toast(msg, ic = 'check') {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = icon(ic, 18) + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3600);
}
const fail = e => toast(e && e.message ? e.message : 'Something went wrong', 'alert');
function every(fn, ms) { const id = setInterval(fn, ms); st.timers.push(id); return id; }
function clearTimers() { st.timers.forEach(clearInterval); st.timers = []; }
const empty = (ic, title, text, action = '') => `<div class="empty">${icon(ic, 28)}<b>${title}</b><p>${text}</p>${action}</div>`;
const loading = (t = 'Loading…') => `<div class="empty"><span class="ldr"></span><p>${t}</p></div>`;

/* ---------- files ---------- */
function download(name, content, type = 'text/plain') {
  const blob = new Blob([content], { type: type + ';charset=utf-8' }), url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const csvCell = v => { const s = Array.isArray(v) ? v.join('; ') : String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCSV = (headers, rows) => [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))].join('\n');
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const pickFile = accept => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });

/* ---------- lookups (names from other collections for select fields) ---------- */
const LOOKUP = { campuses: 'name', students: 'name', teachers: 'name', staff: 'name', buses: 'busNo', departments: 'name', courses: 'title', clubs: 'name', vendors: 'name' };
async function lookup(col) { try { return (await API.list(col, { sort: LOOKUP[col] })).map(d => d[LOOKUP[col]]).filter(Boolean); } catch (e) { return []; } }

/* ---------- overlays ---------- */
function closeOverlays() { $$('.scrim,.cmdk,.drawer,.modal').forEach(x => x.remove()); document.body.classList.remove('lock'); }
function openModal(html, init, cls = '') {
  closeOverlays();
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeOverlays;
  const m = document.createElement('div'); m.className = 'modal ' + cls; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.innerHTML = `<div class="mbox">${html}</div>`;
  document.body.append(sc, m); if (init) init(m);
  const f = $('input:not([type=hidden]),select,textarea,button', m); if (f) f.focus();
  return m;
}
function openDrawer(html, init) {
  closeOverlays();
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeOverlays;
  const d = document.createElement('aside'); d.className = 'drawer'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.innerHTML = html;
  document.body.append(sc, d); wireCharts(d); countUp(d); if (init) init(d);
  const c = $('[data-close]', d); if (c) c.focus();
  return d;
}
const modalHead = (title, sub = '') => `<div class="mhd"><div><h2>${title}</h2>${sub ? `<p class="note">${sub}</p>` : ''}</div><button class="icon-btn" data-close aria-label="Close">${icon('x', 18)}</button></div>`;
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeOverlays(); });

function confirmBox(text, ok = 'Delete', danger = true) {
  return new Promise(res => {
    openModal(`${modalHead('Please confirm')}<p style="margin-top:12px;line-height:1.6">${text}</p><div class="mft"><button class="btn" data-no>Cancel</button><button class="btn ${danger ? 'dng' : 'pri'}" data-yes>${ok}</button></div>`, m => {
      $('[data-no]', m).onclick = () => { closeOverlays(); res(false); };
      $('[data-yes]', m).onclick = () => { closeOverlays(); res(true); };
      $('[data-close]', m).addEventListener('click', () => res(false));
    }, 'sm');
  });
}

/* Form builder. field: {k, l (label), t (type), o (options array | lookup collection name), req, ph, min, max, step, full, help, def} */
async function formModal({ title, sub = '', fields, values = {}, submit = 'Save', onSubmit }) {
  const opts = {};
  await Promise.all(fields.filter(f => typeof f.o === 'string').map(async f => { opts[f.k] = await lookup(f.o); }));
  const val = f => values[f.k] !== undefined && values[f.k] !== null ? values[f.k] : (f.def !== undefined ? (typeof f.def === 'function' ? f.def() : f.def) : '');
  const input = f => {
    const v = val(f), id = 'f-' + f.k, req = f.req ? 'required' : '', ph = f.ph ? `placeholder="${esc(f.ph)}"` : '';
    let o = Array.isArray(f.o) ? f.o : typeof f.o === 'string' ? opts[f.k] : null;
    if (f.t === 'textarea') return `<textarea class="inp" id="${id}" name="${f.k}" rows="${f.rows || 3}" ${req} ${ph}>${esc(v)}</textarea>`;
    if (o && (o.length || f.t === 'select')) {
      if (v && !o.map(String).includes(String(v))) o = [v, ...o];
      return `<select class="inp" id="${id}" name="${f.k}" ${req}>${f.req ? '' : '<option value="">—</option>'}${o.map(x => `<option ${String(x) === String(v) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
    }
    const type = f.t && f.t !== 'select' ? f.t : 'text';
    const hint = typeof f.o === 'string' && !(opts[f.k] || []).length ? `placeholder="${esc('Type a name (no ' + f.o + ' added yet)')}"` : ph;
    return `<input class="inp" id="${id}" name="${f.k}" type="${type}" value="${esc(v)}" ${req} ${hint} ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} ${f.step ? `step="${f.step}"` : type === 'number' ? 'step="any"' : ''}>`;
  };
  return new Promise(resolve => {
    openModal(`${modalHead(title, sub)}<form class="fgrid" novalidate>${fields.map(f => `<label class="field ${f.full || f.t === 'textarea' ? 'full' : ''}" for="f-${f.k}">${esc(f.l)}${f.req ? ' <span class="req">*</span>' : ''}${input(f)}${f.help ? `<small class="note">${f.help}</small>` : ''}</label>`).join('')}<p class="ferr full" role="alert"></p><div class="mft full"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri" type="submit">${icon('check', 18)}${submit}</button></div></form>`, m => {
      const form = $('form', m);
      form.onsubmit = async e => {
        e.preventDefault();
        const out = {}; let bad = null;
        fields.forEach(f => {
          const el = form.elements[f.k]; let v = el ? el.value.trim() : '';
          if (f.t === 'number' && v !== '') v = Number(v);
          if (f.t === 'list') v = v ? v.split(',').map(x => x.trim()).filter(Boolean) : [];
          if (f.req && (v === '' || (Array.isArray(v) && !v.length)) && !bad) bad = f;
          if (f.t === 'number' && v !== '' && ((f.min != null && v < f.min) || (f.max != null && v > f.max)) && !bad) bad = f;
          out[f.k] = v;
        });
        const er = $('.ferr', m);
        if (bad) { er.textContent = `${bad.l}: ${bad.req && (out[bad.k] === '' || !String(out[bad.k]).length) ? 'this field is required' : `must be between ${bad.min} and ${bad.max}`}`; form.elements[bad.k].focus(); return; }
        const btn = $('button[type=submit]', m); btn.disabled = true; btn.innerHTML = '<span class="ldr"></span>Saving';
        try { await onSubmit(out); closeOverlays(); resolve(out); }
        catch (err) { er.textContent = err.message; btn.disabled = false; btn.innerHTML = icon('check', 18) + submit; }
      };
      $$('[data-close]', m).forEach(b => b.addEventListener('click', () => resolve(null)));
    }, 'wide');
  });
}

/* ---------- shell ---------- */
function navItem(id, ic, label, n) {
  return `<button class="ni" data-route="${id}" title="${esc(label)}">${icon(ic, 20)}<span class="lbl">${esc(label)}</span><span class="n" data-cnt="${id}">${n || ''}</span></button>`;
}
function buildSide() {
  const a = st.settings.admin || {}, inst = st.settings.institution || {};
  let h = `<div class="brand"><div class="logo">${icon('logo', 24)}</div><div class="brand-t"><b>EduNova</b><span>${esc(inst.name || 'School ERP')}</span></div></div><nav class="nav" aria-label="Modules">`;
  h += `<div class="ng"><div class="ng-b"><div>${navItem('home', 'grid', 'Command Center')}${navItem('live', 'layers', 'Live Campus')}</div></div></div>`;
  GROUPS.forEach(([gid, gl]) => {
    const items = MODULES.filter(m => m.g === gid);
    const shut = store.get('ng-' + gid) === '0';
    h += `<div class="ng ${shut ? 'shut' : ''}" data-g="${gid}"><button class="ng-h" aria-expanded="${!shut}"><span>${gl}</span>${icon('chev', 14)}</button><div class="ng-b"><div>${items.map(m => navItem('m' + m.id, m.ic, m.t)).join('')}</div></div></div>`;
  });
  h += `</nav><div class="side-foot"><button class="who-btn" id="open-settings" title="Institution settings"><div class="avatar">${esc(initials(a.name || 'Admin'))}</div><div class="who"><b>${esc(a.name || 'Set up your profile')}</b><span>${esc(a.role || 'Open settings')}</span></div></button><button class="icon-btn" id="collapse" aria-label="Collapse sidebar">${icon('panel', 18)}</button></div>`;
  $('#side').innerHTML = h;
  paintCounts(); markNav();
}
function buildTop() {
  $('#top').innerHTML = `
    <button class="icon-btn menu-btn" id="menu" aria-label="Open menu">${icon('menu', 20)}</button>
    <div class="crumb"><small id="crumb-s"></small><b id="crumb-t"></b></div>
    <span class="spacer"></span>
    <button class="search" id="open-k" aria-label="Search modules">${icon('search', 18)}<span>Search modules</span><kbd>Ctrl K</kbd></button>
    <button class="pill hide-m" id="db-pill" style="cursor:pointer;gap:6px" title="Database status"><i id="db-dot"></i><span id="db-label">Checking database…</span></button>
    <select class="sel hide-m" id="campus" aria-label="Campus filter"><option value="">All campuses</option></select>
    <button class="icon-btn hide-m" id="rtl" aria-label="Toggle right-to-left layout" title="Right-to-left">${icon('rtl', 18)}</button>
    <button class="icon-btn" id="theme" aria-label="Toggle dark mode">${icon('moon', 18)}</button>
    <button class="icon-btn" id="bell" aria-label="Recent activity">${icon('bell', 18)}<i class="dot" id="bell-dot" hidden></i></button>
    <button class="btn dng hide-m" id="sos">${icon('alert', 18)}Emergency</button>`;
  $('#campus').onchange = e => { st.campus = e.target.value; store.set('campus', st.campus); show(st.route); };
  loadCampusSelect();
}
async function loadCampusSelect() {
  const names = await lookup('campuses');
  const sel = $('#campus'); if (!sel) return;
  if (st.campus && !names.includes(st.campus)) { st.campus = ''; store.set('campus', ''); }
  sel.innerHTML = `<option value="">All campuses</option>${names.map(n => `<option ${n === st.campus ? 'selected' : ''}>${esc(n)}</option>`).join('')}`;
}
function setTheme(t) {
  document.documentElement.dataset.theme = t; store.set('theme', t);
  const b = $('#theme'); if (b) b.innerHTML = icon(t === 'dark' ? 'sun' : 'moon', 18);
}
function paintCounts() {
  Object.entries(MCOL).forEach(([id, col]) => { const el = $(`[data-cnt="m${id}"]`); if (el) el.textContent = st.counts[col] ? st.counts[col] : ''; });
}
function bumpCount(col, d) { if (st.counts[col] != null) { st.counts[col] = Math.max(0, st.counts[col] + d); paintCounts(); } if (col === 'campuses') loadCampusSelect(); }
async function refreshStatus() {
  try {
    const s = await API.req('GET', '/api/status');
    st.connected = s.connected; st.counts = s.counts || {}; paintCounts();
    const l = $('#db-label'), d = $('#db-dot'), p = $('#db-pill');
    if (l) l.textContent = s.connected ? 'MongoDB connected' : 'Not persistent: DB offline';
    if (d) d.style.background = s.connected ? 'var(--c-green)' : 'var(--c-rose)';
    if (p) p.className = 'pill hide-m ' + (s.connected ? 'lo' : 'hi');
  } catch (e) { /* shown on next attempt */ }
}

/* ---------- router ---------- */
function titleFor(r) {
  const inst = (st.settings.institution || {}).name || 'EduNova';
  if (r === 'home') return [inst, 'Command Center'];
  if (r === 'live') return [inst, 'Live Campus'];
  const m = MBYID[r]; return m ? [(GROUPS.find(g => g[0] === m.g) || [])[1], m.t] : ['', ''];
}
function markNav() { $$('.ni').forEach(n => { const on = n.dataset.route === st.route; n.classList.toggle('on', on); if (on) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); }); }
function show(r) {
  if (r !== 'home' && r !== 'live' && !MBYID[r]) r = 'home';
  clearTimers(); st.route = r; markNav();
  const [s, t] = titleFor(r); $('#crumb-s').textContent = s; $('#crumb-t').textContent = t; document.title = t + ' · EduNova ERP';
  const v = $('#view'), m = MBYID[r];
  let out;
  try { out = r === 'home' ? VIEWS.home() : r === 'live' ? VIEWS.live() : (VIEWS[m.view] ? VIEWS[m.view](m) : genericView(m)); }
  catch (e) { console.error(e); out = `<section class="card">${empty('alert', 'This page failed to load', esc(e.message))}</section>`; }
  if (typeof out === 'string') out = { html: out };
  v.style.animation = 'none'; void v.offsetWidth; v.style.animation = '';
  v.innerHTML = out.html;
  $('#app').classList.remove('open');
  window.scrollTo({ top: 0 });
  wireCharts(v); countUp(v);
  if (out.init) Promise.resolve().then(() => out.init(v)).catch(e => { console.error(e); fail(e); });
  v.focus({ preventScroll: true });
}
function go(r) { if (location.hash.slice(1) === r) show(r); else location.hash = r; }
window.addEventListener('hashchange', () => { if ($('#app')) show(location.hash.slice(1) || 'home'); });

/* ---------- module page building blocks ---------- */
function moduleHead(m, extra = '') {
  return `<section class="card rise" style="--i:0"><div class="mh"><div class="big">${icon(m.ic, 30)}</div><div style="flex:1;min-width:240px"><span class="pill bl">Module ${m.id}</span><h1 style="margin-top:6px">${m.t}</h1><p>${m.b}</p></div>${extra}</div></section>`;
}
function featureGrid(m, ttl = 'Capabilities') {
  const off = ((st.settings.features || {})[m.id]) || [];
  return `<section class="card rise" style="--i:3"><div class="card-h"><div><h3>${ttl}</h3><small id="feat-sum-${m.id}">${m.f.length - off.length} of ${m.f.length} enabled for your institution. Click to turn a capability on or off.</small></div><div class="r"><button class="btn sm" data-allfeat="${m.id}">${icon('check', 16)}Enable all</button></div></div><div class="feat">${m.f.map((f, i) => `<button class="fx ${off.includes(i) ? 'off' : ''}" style="--i:${i}" data-feat="${m.id}:${i}" aria-pressed="${!off.includes(i)}"><span class="ck">${icon('check', 14)}</span>${esc(f)}</button>`).join('')}</div></section>`;
}
async function saveFeatures(mid, off) {
  try { await API.saveSettings({ features: { [mid]: off } }); const s = $('#feat-sum-' + mid), m = MBYID['m' + mid]; if (s && m) s.textContent = `${m.f.length - off.length} of ${m.f.length} enabled for your institution. Click to turn a capability on or off.`; }
  catch (e) { fail(e); }
}
function kpiCard(label, value, ic, tone, sub = '', i = 1) {
  return `<div class="card kpi rise hov" style="--i:${i}"><div class="t"><span class="ico tone-${tone}">${icon(ic, 18)}</span>${esc(label)}</div><div class="v">${value}</div>${sub ? `<div class="note">${sub}</div>` : ''}</div>`;
}
const kv = (v, o = {}) => v == null || v === '' || (typeof v === 'number' && isNaN(v)) ? '<span class="muted">—</span>' : typeof v === 'number' ? num(v, o) : esc(v);

async function studentPicker(root, sel, onPick, opts = {}) {
  const box = $(sel, root);
  const list = await API.students();
  if (!list.length) { box.innerHTML = `<span class="note">No students yet. <a href="#m2">Add students</a> first.</span>`; onPick(null, list); return list; }
  const keep = store.get('pick-student');
  const cur = list.find(s => s.id === keep) || list[0];
  box.innerHTML = `<label class="sr" for="pick-s">Student</label><select class="sel" id="pick-s">${list.map(s => `<option value="${s.id}" ${s.id === cur.id ? 'selected' : ''}>${esc(s.name)} · Gr ${esc(s.grade)}</option>`).join('')}</select>`;
  $('#pick-s', box).onchange = e => { store.set('pick-student', e.target.value); onPick(list.find(s => s.id === e.target.value), list); };
  onPick(cur, list);
  return list;
}

/* Parent-friendly summary from real numbers (same logic as the server assistant) */
function parentSummary(s) {
  const first = String(s.name || '').split(' ')[0] || 'Your child', p = [];
  if (s.att == null) p.push(`No attendance has been recorded for ${first} yet.`);
  else if (s.att >= 95) p.push(`${first}'s attendance is excellent at ${s.att}%.`);
  else if (s.att >= 90) p.push(`${first}'s attendance is ${s.att}%, which is good; a few more days in school would help.`);
  else p.push(`${first}'s attendance is ${s.att}% with ${s.absences} absence(s) recorded. Regular attendance is the biggest lever for progress.`);
  const strong = (s.subjects || []).filter(x => x.total >= 80).map(x => x.subject), weak = (s.subjects || []).filter(x => x.total < 70).map(x => x.subject);
  if (strong.length) p.push(`Strong results in ${strong.join(', ')}.`);
  if (weak.length) p.push(`Extra support is recommended in ${weak.join(', ')}.`);
  if (s.gpa != null) p.push(`Current GPA: ${Number(s.gpa).toFixed(2)}.`);
  if (!strong.length && !weak.length && s.gpa == null) p.push('No grades have been entered yet.');
  return p.join(' ');
}

/* ---------- automated workflow: attendance below threshold → intervention task ---------- */
async function runWorkflow() {
  const th = Number((st.settings.workflow || {}).threshold) || 85;
  const [students, open] = await Promise.all([API.students(), API.list('interventions')]);
  const hit = students.filter(s => (!s.status || s.status === 'Active') && s.att != null && s.att < th);
  const fresh = hit.filter(s => !open.some(i => i.studentId === s.id && i.status !== 'Closed'));
  for (const s of fresh) {
    await API.create('interventions', { student: s.name, studentId: s.id, campus: s.campus || '', reason: `Attendance ${s.att}% (below ${th}%)`, owner: 'Counselor', status: 'Open', guardian: s.guardian || '', source: 'Workflow' });
  }
  return { checked: students.length, hit, created: fresh };
}

/* ---------- delegated events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('.btn');
  if (b) { const r = document.createElement('span'), bb = b.getBoundingClientRect(), s = Math.max(bb.width, bb.height); r.className = 'ripple'; r.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - bb.left - s / 2}px;top:${e.clientY - bb.top - s / 2}px`; b.appendChild(r); setTimeout(() => r.remove(), 700); }
  const nav = e.target.closest('[data-route]'); if (nav) { go(nav.dataset.route); return; }
  const gh = e.target.closest('.ng-h'); if (gh) { const g = gh.parentElement; g.classList.toggle('shut'); const open = !g.classList.contains('shut'); gh.setAttribute('aria-expanded', open); store.set('ng-' + g.dataset.g, open ? '1' : '0'); return; }
  const f = e.target.closest('[data-feat]');
  if (f) {
    const [mid, i] = f.dataset.feat.split(':').map(Number), on = f.getAttribute('aria-pressed') !== 'true';
    f.setAttribute('aria-pressed', on); f.classList.toggle('off', !on);
    const off = $$(`[data-feat^="${mid}:"]`).filter(x => x.getAttribute('aria-pressed') !== 'true').map(x => +x.dataset.feat.split(':')[1]);
    saveFeatures(mid, off); toast(`${f.textContent.trim()} ${on ? 'enabled' : 'disabled'}`, on ? 'check' : 'x'); return;
  }
  const af = e.target.closest('[data-allfeat]'); if (af) { $$(`[data-feat^="${af.dataset.allfeat}:"]`).forEach(x => { x.setAttribute('aria-pressed', 'true'); x.classList.remove('off'); }); saveFeatures(+af.dataset.allfeat, []); toast('All capabilities enabled'); return; }
  if (e.target.closest('#collapse')) { $('#app').classList.toggle('mini'); store.set('mini', $('#app').classList.contains('mini') ? '1' : '0'); }
  if (e.target.closest('#menu')) $('#app').classList.add('open');
  if (e.target.closest('.scrim-s')) $('#app').classList.remove('open');
  if (e.target.closest('#theme')) { const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches); setTheme(dark ? 'light' : 'dark'); }
  if (e.target.closest('#rtl')) { const r = document.documentElement.dir === 'rtl'; document.documentElement.dir = r ? 'ltr' : 'rtl'; store.set('dir', document.documentElement.dir); toast(r ? 'Left-to-right layout' : 'Right-to-left layout enabled', 'globe'); }
  if (e.target.closest('#open-k')) openK();
  if (e.target.closest('#db-pill')) openDBStatus();
  if (e.target.closest('#sos')) openSOS();
  if (e.target.closest('#bell')) openActivity();
  if (e.target.closest('#open-settings')) openSettings();
});
window.addEventListener('scroll', () => { const t = $('#top'); if (t) t.classList.toggle('scrolled', scrollY > 6); }, { passive: true });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && $('#app')) { e.preventDefault(); openK(); }
  if (e.key === 'Escape') closeOverlays();
});

/* ---------- command palette ---------- */
function openK() {
  closeOverlays();
  const items = [{ r: 'home', t: 'Command Center', ic: 'grid', s: 'Overview' }, { r: 'live', t: 'Live Campus', ic: 'layers', s: 'Operations' }].concat(MODULES.map(m => ({ r: 'm' + m.id, t: m.t, ic: m.ic, s: 'Module ' + m.id })));
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeOverlays;
  const k = document.createElement('div'); k.className = 'cmdk'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', 'Search');
  k.innerHTML = `<input id="kq" placeholder="Jump to a module…" autocomplete="off" aria-label="Search modules"><ul id="kl"></ul>`;
  document.body.append(sc, k);
  let sel = 0, cur = items;
  const draw = () => { $('#kl').innerHTML = cur.map((x, i) => `<li><button class="${i === sel ? 'on' : ''}" data-i="${i}">${icon(x.ic, 18)}${esc(x.t)}<small>${x.s}</small></button></li>`).join('') || '<li style="padding:18px;color:var(--ink-3)">No match</li>'; const on = $('#kl .on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
  draw(); $('#kq').focus();
  $('#kq').oninput = e => { const q = e.target.value.toLowerCase(); cur = items.filter(x => (x.t + ' ' + (MBYID[x.r] ? MBYID[x.r].f.join(' ') : '')).toLowerCase().includes(q)); sel = 0; draw(); };
  $('#kq').onkeydown = e => { if (e.key === 'ArrowDown') { sel = Math.min(cur.length - 1, sel + 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } if (e.key === 'Enter' && cur[sel]) { closeOverlays(); go(cur[sel].r); } };
  $('#kl').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { const x = cur[+b.dataset.i]; closeOverlays(); go(x.r); } };
}

/* ---------- activity drawer (bell) ---------- */
async function openActivity() {
  const d = openDrawer(`${modalHead('Recent activity', 'Every create, update and delete is recorded here')}<div class="list" id="act-l">${loading()}</div>`);
  store.set('seen-act', new Date().toISOString()); const dot = $('#bell-dot'); if (dot) dot.hidden = true;
  try {
    const a = (await API.list('activities', { limit: 60 }));
    $('#act-l', d).innerHTML = a.length ? a.map(actItem).join('') : empty('bell', 'No activity yet', 'Actions you take in any module will appear here.');
  } catch (e) { $('#act-l', d).innerHTML = empty('alert', 'Could not load activity', esc(e.message)); }
}
const actItem = a => `<div class="li"><div class="ic-b tone-${esc(a.tone || 'bl')}">${icon(a.icon || 'check', 18)}</div><div class="tx"><b>${esc(a.text)}</b><small>${ago(a.createdAt)}${a.module && MBYID['m' + a.module] ? ' · ' + esc(MBYID['m' + a.module].t) : ''}</small></div></div>`;

/* ---------- database status drawer ---------- */
async function openDBStatus() {
  const d = openDrawer(`${modalHead('Database status')}<div id="dbs">${loading()}</div>`);
  try {
    const s = await API.req('GET', '/api/status');
    const rows = Object.entries(s.counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    $('#dbs', d).innerHTML = `<div class="card" style="background:var(--${s.connected ? 'green' : 'rose'}-soft);border-color:transparent;margin-top:6px"><span class="pill ${s.connected ? 'lo' : 'hi'}"><i></i>${s.connected ? 'MongoDB connected' : 'Database offline'}</span><p style="margin-top:10px;font-size:.88rem;line-height:1.6">${esc(s.message)}</p>${s.error ? `<p class="note" style="margin-top:6px">Reason: ${esc(s.error)}</p>` : ''}</div>
    <h3 style="font-size:1rem;margin:16px 0 10px">Records stored</h3>${rows.length ? `<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">${rows.map(([c, n]) => `<div class="card" style="padding:12px"><b style="font:700 1.4rem var(--font-d);color:var(--brand)">${n.toLocaleString()}</b><div class="note">${esc(c)}</div></div>`).join('')}</div>` : empty('folder', 'No records yet', 'The database is empty. Start by adding campuses and students.')}
    ${s.connected ? '' : `<div class="card" style="margin-top:14px"><h3 style="font-size:1rem">How to connect MongoDB</h3><p class="note" style="line-height:1.6;margin-top:6px">Set <code>MONGODB_URI</code> in <code>.env.local</code> (local) or in your Vercel project's Environment Variables, then restart/redeploy.</p></div>`}`;
  } catch (e) { $('#dbs', d).innerHTML = empty('alert', 'Status unavailable', esc(e.message)); }
}

/* ---------- settings ---------- */
const CURRENCIES = ['USD', 'PKR', 'EUR', 'GBP', 'AED', 'SAR', 'INR', 'CAD', 'AUD'];
function openSettings() {
  const s = st.settings, i = s.institution || {}, a = s.admin || {}, w = s.workflow || {};
  openModal(`${modalHead('Institution settings', 'Saved to the database and used across every module')}
  <form class="fgrid" id="setf">
    <label class="field full">Institution / district name <span class="req">*</span><input class="inp" name="iname" required value="${esc(i.name || '')}" placeholder="e.g. City Grammar School System"></label>
    <label class="field">Administrator name<input class="inp" name="aname" value="${esc(a.name || '')}" placeholder="Your full name"></label>
    <label class="field">Administrator role<input class="inp" name="arole" value="${esc(a.role || '')}" placeholder="e.g. Principal"></label>
    <label class="field">Currency<select class="inp" name="cur">${CURRENCIES.map(c => `<option ${c === (i.currency || 'USD') ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="field">Intervention threshold (attendance %)<input class="inp" name="th" type="number" min="50" max="100" value="${esc(w.threshold || 85)}"></label>
    <p class="ferr full" role="alert"></p>
    <div class="mft full">${st.auth.required ? `<button type="button" class="btn" id="signout">${icon('logout', 16)}Sign out</button><span class="spacer"></span>` : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn pri" type="submit">${icon('check', 18)}Save settings</button></div>
  </form>`, m => {
    const f = $('#setf', m);
    f.onsubmit = async e => {
      e.preventDefault();
      if (!f.iname.value.trim()) { $('.ferr', m).textContent = 'Institution name is required'; return; }
      try {
        await API.saveSettings({ institution: { name: f.iname.value.trim(), currency: f.cur.value }, admin: { name: f.aname.value.trim(), role: f.arole.value.trim() }, workflow: { threshold: Number(f.th.value) || 85 } });
        closeOverlays(); buildSide(); show(st.route); toast('Settings saved');
      } catch (err) { $('.ferr', m).textContent = err.message; }
    };
    const so = $('#signout', m); if (so) so.onclick = async () => { await fetch('/api/auth', { method: 'DELETE' }); location.reload(); };
  }, 'wide');
}

/* ---------- one-tap emergency mode ---------- */
async function openSOS() {
  let d;
  try { d = await API.dashboard(); } catch (e) { return fail(e); }
  const c = d.counts, community = c.students + c.staff + c.teachers + c.guardians;
  const kinds = ['Lockdown', 'Evacuation', 'Severe weather', 'Medical emergency', 'Shelter in place'];
  const aud = [['Entire community', community], ['Staff only', c.staff + c.teachers], ['Parents only', c.guardians], ['Students only', c.students]];
  const cons = st.settings.connectors || {}, live = ['Twilio', 'SendGrid', 'Firebase Push'].filter(n => cons[n] === 'Live');
  openModal(`<div id="sosbox">${modalHead('One-Tap Emergency Mode', 'Hold the button to raise a district-wide alert')}
  ${d.alerts.length ? `<div class="card" style="margin-top:12px;background:var(--rose-soft);border-color:transparent"><b>${d.alerts.length} alert(s) currently active</b><div class="note">${d.alerts.map(a => esc(a.kind) + ' · ' + ago(a.createdAt)).join('<br>')}</div><button class="btn sm pri" id="clear0" style="margin-top:8px">${icon('check', 16)}Send all-clear</button></div>` : ''}
  <div style="margin-top:18px" class="field">Alert type<div class="chips" id="sk">${kinds.map((k, i) => `<button class="chip ${i ? '' : 'on'}" data-k="${k}">${k}</button>`).join('')}</div></div>
  <div style="margin-top:14px" class="field">Audience<div class="chips" id="sa">${aud.map((a, i) => `<button class="chip ${i ? '' : 'on'}" data-n="${a[1]}">${a[0]} · ${a[1].toLocaleString()}</button>`).join('')}</div></div>
  <div class="hold" id="hold" role="button" tabindex="0" aria-label="Hold to send alert"><svg class="hold-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="3"/><circle id="hp" cx="50" cy="50" r="47" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg><span class="t">${icon('alert', 32)}<span>Hold to send</span></span></div>
  <p class="note" style="text-align:center">Hold for 1.5 seconds; release early to cancel. ${live.length ? 'Delivery via: ' + live.join(', ') + '.' : 'The alert is recorded and shown on every open dashboard. To also send SMS/email/push, mark a provider as Live in Integrations &amp; API.'}</p></div>`, m => {
    $$('#sk .chip,#sa .chip', m).forEach(ch => ch.onclick = () => { $$('.chip', ch.parentElement).forEach(x => x.classList.remove('on')); ch.classList.add('on'); });
    const allClear = async () => { try { for (const a of d.alerts) await API.update('emergencyalerts', a.id, { active: false, clearedAt: new Date().toISOString() }); closeOverlays(); toast('All-clear recorded', 'shield'); show(st.route); } catch (e) { fail(e); } };
    const c0 = $('#clear0', m); if (c0) c0.onclick = allClear;
    const hold = $('#hold', m), hp = $('#hp', m); let t0 = 0, raf = 0, down = false;
    const tick = t => { if (!down) return; const p = Math.min(1, (t - t0) / 1500); hp.setAttribute('stroke-dasharray', `${p * 100} 100`); if (p >= 1) { down = false; fire(); return; } raf = requestAnimationFrame(tick); };
    const start = e => { e.preventDefault(); down = true; t0 = performance.now(); raf = requestAnimationFrame(tick); };
    const stop = () => { down = false; cancelAnimationFrame(raf); hp.setAttribute('stroke-dasharray', '0 100'); };
    hold.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, stop));
    hold.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); } });
    async function fire() {
      const kind = $('#sk .on', m).dataset.k, n = +$('#sa .on', m).dataset.n, who = $('#sa .on', m).textContent.split(' · ')[0];
      try {
        const a = await API.create('emergencyalerts', { kind, audience: who, recipients: n, campus: st.campus || 'All campuses', active: true, channels: live });
        $('#sosbox', m).innerHTML = `<div class="sent"><div style="text-align:center"><span class="tone-ro" style="width:68px;height:68px;border-radius:50%;display:inline-grid;place-items:center;animation:pop .6s var(--ease)">${icon('alert', 36)}</span><h2 style="font-size:1.5rem;margin-top:10px">${esc(kind)} alert is active</h2><p class="note">${esc(who)} · ${n.toLocaleString()} people on record · ${fmtTime(a.createdAt)}</p><p class="note" style="margin-top:8px">${live.length ? 'Delivery providers: ' + esc(live.join(', ')) : 'Recorded in the database and displayed on every dashboard. No SMS/email provider is marked Live.'}</p></div><div style="display:flex;gap:10px;margin-top:20px;justify-content:center"><button class="btn" data-close>Close</button><button class="btn pri" id="clear">${icon('check', 18)}Send all-clear</button></div></div>`;
        $('#clear', m).onclick = async () => { try { await API.update('emergencyalerts', a.id, { active: false, clearedAt: new Date().toISOString() }); closeOverlays(); toast('All-clear recorded', 'shield'); show(st.route); } catch (e) { fail(e); } };
        show(st.route);
      } catch (e) { fail(e); }
    }
  });
}

/* ---------- sign-in ---------- */
function showLogin() {
  if ($('#login')) return;
  const root = $('#edunova-root') || document.body;
  root.innerHTML = `<div class="login" id="login"><form class="card" id="lf"><div class="brand" style="padding:0 0 18px"><div class="logo">${icon('logo', 24)}</div><div class="brand-t"><b style="color:var(--ink)">EduNova</b><span style="color:var(--ink-3)">School ERP</span></div></div><h2>Sign in</h2><p class="note" style="margin:4px 0 16px">Administrator access is required.</p><label class="field">Password<input class="inp" type="password" name="pw" autocomplete="current-password" required></label><p class="ferr" role="alert"></p><button class="btn pri" type="submit" style="width:100%;margin-top:6px">${icon('key', 18)}Sign in</button></form></div><div class="toasts" id="toasts" aria-live="polite"></div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: e.target.pw.value }) });
    const j = await r.json().catch(() => ({}));
    if (j.success) location.reload(); else $('.ferr').textContent = j.error || 'Sign-in failed';
  };
  $('#lf input').focus();
}

/* ---------- boot ---------- */
async function boot() {
  const t = store.get('theme'); if (t) document.documentElement.dataset.theme = t;
  if (store.get('dir')) document.documentElement.dir = store.get('dir');
  try { st.auth = await (await fetch('/api/auth')).json(); } catch (e) { st.auth = { required: false, authed: true }; }
  if (st.auth.required && !st.auth.authed) return showLogin();
  try { st.settings = (await API.req('GET', '/api/settings')).data || {}; } catch (e) { st.settings = {}; }
  st.campus = store.get('campus') || '';
  const root = $('#edunova-root') || document.body;
  root.innerHTML = `<div class="app ${store.get('mini') === '1' ? 'mini' : ''}" id="app"><aside class="side" id="side" aria-label="Sidebar"></aside><div class="scrim-s"></div><div class="main"><header class="top" id="top"></header><main class="view" id="view" tabindex="-1"></main></div></div><div class="toasts" id="toasts" aria-live="polite"></div>`;
  buildSide(); buildTop();
  if (!t) $('#theme').innerHTML = icon(matchMedia('(prefers-color-scheme:dark)').matches ? 'sun' : 'moon', 18); else setTheme(t);
  show(location.hash.slice(1) || 'home');
  refreshStatus(); setInterval(refreshStatus, 30000);
  // unseen-activity dot
  const seen = store.get('seen-act');
  API.list('activities', { limit: 1 }).then(a => { if (a[0] && (!seen || a[0].createdAt > seen)) $('#bell-dot').hidden = false; }).catch(() => { });
}
