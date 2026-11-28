/* Views part 1: Command Center, Live Campus, AI School Assistant, Student Information System, Admissions.
   Every number on these pages is computed from records in the database. */

/* ===== Setup card (shown until the institution is named) ===== */
function setupCard() {
  return `<section class="card rise" style="--i:0;border-color:var(--c-brand)"><div class="card-h"><span class="ic-b tone-bl" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center">${icon('gear', 22)}</span><div><h3>Set up your institution</h3><small>Name your school or district and the administrator. Then add campuses and students.</small></div><div class="r"><button class="btn pri" id="setup-go">${icon('gear', 18)}Open settings</button></div></div>
  <div class="grid g3" style="gap:10px">${[['1', 'Name your institution', 'Settings', 'gear', ''], ['2', 'Add campuses', 'Multi-School Management', 'building', 'm1'], ['3', 'Add or import students', 'Student Information System', 'users', 'm2']].map(s => `<button class="li card hov" style="text-align:start" ${s[4] ? `data-route="${s[4]}"` : 'id="setup-go2"'}><div class="ic-b tone-bl">${s[0]}</div><div class="tx"><b>${s[1]}</b><small>${s[2]}</small></div></button>`).join('')}</div></section>`;
}

/* ===== Command Center ===== */
VIEWS.home = () => {
  const h = new Date().getHours(), greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const a = st.settings.admin || {}, inst = st.settings.institution || {};
  return {
    html: `${inst.name ? '' : setupCard()}<div id="alertbar"></div>
    <section class="hero rise"><div class="grain"></div><div class="hero-grid"><div><span class="live"><i></i>Live · ${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span><h1 style="margin-top:16px">${greet}${a.name ? ', ' + esc(a.name.split(' ').slice(0, 2).join(' ')) : ''}.</h1><p id="hero-sum">Loading today's picture of ${esc(inst.name || 'your institution')}…</p><div class="row"><button class="btn pri" data-route="m32">${icon('sparkles', 18)}Ask the School Assistant</button><button class="btn" data-route="m26">${icon('eye', 18)}Review risk students</button><button class="btn" id="mrep">${icon('file', 18)}Monthly report</button></div></div>
    <div class="hero-stats">${[['h-camp', 'Campuses'], ['h-stu', 'Students'], ['h-adm', 'Applicants'], ['h-tea', 'Teachers'], ['h-staff', 'Staff'], ['h-bus', 'Buses']].map(x => `<div class="hs"><b id="${x[0]}">–</b><span>${x[1]}</span></div>`).join('')}</div></div></section>
    <div class="grid g3" id="kpis">${loading()}</div>
    <div class="split">
      <section class="card rise" style="--i:7"><div class="card-h"><div><h3>Attendance trend</h3><small>% present per day from submitted registers</small></div></div><div id="trend">${loading()}</div></section>
      <section class="card rise" style="--i:8;background:linear-gradient(160deg,var(--surface),var(--surface-2))"><div class="card-h"><span class="ico tone-vi" style="width:34px;height:34px;border-radius:11px;display:grid;place-items:center">${icon('sparkles', 18)}</span><div><h3>Insights</h3><small>Generated from your current records</small></div></div><div id="ins" style="display:grid;gap:12px">${loading()}</div></section>
    </div>
    <div class="split rev">
      <section class="card rise" style="--i:9"><div class="card-h"><div><h3>Campus comparison</h3><small>Active students per campus</small></div><button class="btn sm r" data-route="m1">Open</button></div><div id="camp-chart">${loading()}</div></section>
      <section class="card rise" style="--i:10"><div class="card-h"><div><h3>Early Intervention Engine</h3><small>Highest risk scores (attendance + grades)</small></div><button class="btn sm r" data-route="m26">All</button></div><div class="list" id="top-risk">${loading()}</div></section>
    </div>
    <div class="grid g3">
      <section class="card rise" style="--i:11"><div class="card-h"><div><h3>Live activity</h3><small>Latest changes saved to the database</small></div><span class="pill tl r"><i></i>Live</span></div><div class="list" id="feed">${loading()}</div></section>
      <section class="card rise" style="--i:12"><div class="card-h"><div><h3>Fee collection</h3><small>All invoices, by status</small></div></div><div id="fee-donut">${loading()}</div></section>
      <section class="card rise" style="--i:13"><div class="card-h"><div><h3>Automated workflow</h3><small id="wf-sub">Attendance below threshold → intervention task</small></div><button class="btn sm pri r" id="wf-run">${icon('play', 16)}Run now</button></div><div style="display:grid;gap:8px" id="mini-wf">${['Attendance below threshold', 'Flag for counselor', 'Record guardian follow-up', 'Create intervention task'].map((t, i) => `<div class="wn" data-s="${i}">${icon(['eye', 'user', 'mail', 'zap'][i], 18)}${t}</div>`).join('')}</div><p class="note" style="margin-top:12px" id="wf-note"></p></section>
    </div>
    <section class="card rise" style="--i:14"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px"><div style="display:flex;align-items:center;gap:10px" id="sys-state"></div><div class="note" id="sys-sync"></div></div></section>`,
    init: v => {
      const th = Number((st.settings.workflow || {}).threshold) || 85;
      $('#wf-sub', v).textContent = `Attendance below ${th}% → intervention task`;
      const go2 = $('#setup-go', v), go3 = $('#setup-go2', v); if (go2) go2.onclick = openSettings; if (go3) go3.onclick = openSettings;
      let last = null;
      const render = d => {
        last = d;
        const k = d.kpis, c = d.counts;
        [['h-camp', c.campuses], ['h-stu', c.students], ['h-adm', c.applicantsOpen], ['h-tea', c.teachers], ['h-staff', c.staff], ['h-bus', c.buses]].forEach(([id, n]) => { const el = $('#' + id, v); if (el) el.textContent = Number(n).toLocaleString(); });
        const parts = [];
        if (!c.students) parts.push('No students are enrolled yet. Add campuses and students to bring this dashboard to life.');
        else {
          parts.push(`${c.students.toLocaleString()} active student${c.students === 1 ? '' : 's'}${c.campuses ? ` across ${c.campuses} campus${c.campuses === 1 ? '' : 'es'}` : ''}.`);
          if (k.attendanceToday != null) parts.push(`Attendance today: ${k.attendanceToday}%.`); else if (c.registersToday === 0) parts.push('No attendance registers submitted today yet.');
          if (k.riskCount) parts.push(`${k.riskCount} student${k.riskCount === 1 ? ' is' : 's are'} flagged high-risk.`);
        }
        if (k.activeAlerts) parts.push(`${k.activeAlerts} emergency alert(s) active.`);
        $('#hero-sum', v).textContent = parts.join(' ');
        $('#alertbar', v).innerHTML = d.alerts.length ? `<div class="banner rise">${icon('alert', 20)}${d.alerts.map(x => esc(x.kind) + ' alert active since ' + fmtTime(x.createdAt)).join(' · ')}<button class="btn sm" id="ab-clear">${icon('check', 16)}Send all-clear</button></div>` : '';
        const abc = $('#ab-clear', v); if (abc) abc.onclick = async () => { try { for (const x of d.alerts) await API.update('emergencyalerts', x.id, { active: false, clearedAt: new Date().toISOString() }); toast('All-clear recorded', 'shield'); sync(); } catch (e) { fail(e); } };
        const tr = d.trend.map(x => x.pct);
        const K = [
          ['Active students', c.students, 0, '', `${c.allStudents - c.students} inactive (transferred/withdrawn/graduated)`, C.b, 'users', null],
          ['Average attendance', k.attendance, 1, '%', k.attendanceSessions ? `From ${k.attendanceSessions} day(s) of registers` : 'No registers submitted yet', C.t, 'clip', tr],
          ['Average GPA', k.avgGpa, 2, '', k.gpaCount ? `${k.gpaCount} student(s) with grades` : 'No grades entered yet', C.v, 'cap', null],
          ['Fees collected', k.feesCollected, 0, '%', k.invoiceCount ? `${money(d.fees.paid)} of ${money(d.fees.total)}` : 'No invoices yet', C.a, 'wallet', null],
          ['Buses on route', k.busesTotal ? k.busesOnRoute : null, 0, k.busesTotal ? ' / ' + k.busesTotal : '', k.busesTotal ? `${k.busesTotal - k.busesOnRoute} not on route` : 'No buses registered', C.g, 'bus', null],
          ['Open incidents', k.openIncidents, 0, '', k.openIncidents ? `${k.activeAlerts} emergency alert(s), ${k.openIncidents - k.activeAlerts} open safety record(s)` : 'All clear', C.r, 'shield', null]
        ];
        $('#kpis', v).innerHTML = K.map((x, i) => `<div class="card kpi hov rise" style="--i:${i + 1}"><div class="t"><span class="ico" style="background:color-mix(in srgb,${x[5]} 16%,transparent);color:${x[5]}">${icon(x[6], 18)}</span>${x[0]}</div><div class="v">${x[1] == null ? '<span class="muted">—</span>' : num(x[1], { dec: x[2] })}<small>${x[1] == null ? '' : x[3]}</small></div><div class="note">${esc(x[4])}</div>${x[7] && x[7].length > 1 ? spark(x[7], x[5]) : ''}</div>`).join('');
        $('#trend', v).innerHTML = d.trend.length >= 2 ? areaChart(d.trend.map(x => fmtDate(x.date).replace(/,? \d{4}$/, '')), [{ name: 'Present', data: tr, color: C.b, suffix: '%' }], { h: 260, fmtY: x => x.toFixed(0) + '%', label: 'Attendance trend' })
          : empty('clip', 'Not enough attendance data yet', 'Submit class registers in the Teacher Dashboard. The trend appears after two days of registers.', '<button class="btn sm" data-route="m7">Take attendance</button>');
        const ins = [];
        if (k.riskCount) ins.push(['ro', 'alert', `${k.riskCount} student(s) have a high risk score. ${d.topRisk.filter(s => !s.hasIntervention).length} of the top cases have no open intervention.`]);
        if (d.fees.overdueCount) ins.push(['am', 'wallet', `${d.fees.overdueCount} invoice(s) are overdue, totalling ${money(d.fees.overdue)}.`]);
        if (c.applicantsOpen) ins.push(['tl', 'file', `${c.applicantsOpen} application(s) are still in the admissions pipeline.`]);
        if (k.busesTotal && k.busesOnRoute < k.busesTotal) ins.push(['bl', 'bus', `${k.busesTotal - k.busesOnRoute} of ${k.busesTotal} bus(es) are not on route.`]);
        if (c.openInterventions) ins.push(['vi', 'zap', `${c.openInterventions} intervention task(s) are open.`]);
        if (c.students && k.attendanceToday == null) ins.push(['am', 'clip', 'No attendance has been recorded today.']);
        $('#ins', v).innerHTML = ins.length ? ins.map((x, i) => `<div class="li" style="align-items:flex-start;animation:rise .6s var(--ease) backwards;animation-delay:${i * 120}ms"><div class="ic-b tone-${x[0]}">${icon(x[1], 18)}</div><div class="tx"><b style="font-weight:600">${esc(x[2])}</b></div></div>`).join('') : empty('sparkles', 'Nothing needs attention', c.students ? 'No risks, overdue fees or open items were found in your records.' : 'Insights appear once you add students, invoices and attendance.');
        $('#camp-chart', v).innerHTML = d.campusStats.length ? barChart(d.campusStats.map(x => x.name.length > 12 ? x.name.split(' ')[0] : x.name), [{ name: 'Students', data: d.campusStats.map(x => x.students), color: C.b }], { h: 250, label: 'Students by campus' })
          : empty('building', 'No campuses yet', 'Add your campuses in Multi-School Management.', '<button class="btn sm" data-route="m1">Add campus</button>');
        $('#top-risk', v).innerHTML = d.topRisk.length ? d.topRisk.map((s, i) => `<div class="li" style="animation:rise .6s var(--ease) backwards;animation-delay:${i * 90}ms">${ring(s.risk, { size: 46, thick: 6, color: s.risk >= 60 ? C.r : C.a })}<div class="tx"><b>${esc(s.name)}</b><small>Gr ${esc(s.grade)}${s.campus ? ' · ' + esc(s.campus) : ''} · ${esc(s.reasons.join('; ') || 'below target')}</small></div>${s.hasIntervention ? '<span class="pill vi">Open task</span>' : `<button class="btn sm" data-act="${s.id}">Act</button>`}</div>`).join('')
          : empty('shield', 'No students at risk', c.students ? 'Risk scores are computed from attendance and grades.' : 'Add students, attendance and grades to compute risk.');
        $('#feed', v).innerHTML = d.activities.length ? d.activities.slice(0, 6).map(actItem).join('') : empty('bell', 'No activity yet', 'Changes made in any module show up here.');
        const f = d.fees;
        $('#fee-donut', v).innerHTML = f.total ? `${donut([{ l: 'Paid', v: f.paid, c: C.g }, { l: 'Pending', v: f.pending, c: C.a }, { l: 'Overdue', v: f.overdue, c: C.r }], { center: k.feesCollected + '%', sub: 'collected' })}<div class="legend" style="justify-content:center;margin-top:14px"><span><i style="background:var(--c-green)"></i>Paid ${money(f.paid)}</span><span><i style="background:var(--c-amber)"></i>Pending ${money(f.pending)}</span><span><i style="background:var(--c-rose)"></i>Overdue ${money(f.overdue)}</span></div>`
          : empty('wallet', 'No invoices yet', 'Create invoices in Finance & School Accounting.', '<button class="btn sm" data-route="m12">Open finance</button>');
        const wfLast = d.activities.find(x => x.event === 'interventions.created');
        $('#wf-note', v).textContent = `${c.openInterventions} open intervention task(s).${wfLast ? ' Last task created ' + ago(wfLast.createdAt) + '.' : ' The workflow has not created any tasks yet.'}`;
        $('#sys-state', v).innerHTML = `<span class="pill ${d.connected ? 'lo' : 'hi'}"><i></i>${d.connected ? 'Connected' : 'Not persistent'}</span><b style="font-size:.9rem">${d.connected ? 'MongoDB database: all changes are saved permanently' : 'Database offline: changes are kept in temporary server memory'}</b>`;
        $('#sys-sync', v).textContent = 'Last refreshed ' + new Date().toLocaleTimeString();
        wireCharts(v); countUp($('#kpis', v));
      };
      const sync = () => API.dashboard().then(render).catch(e => { $('#hero-sum', v).textContent = 'Could not load dashboard: ' + e.message; });
      sync(); every(sync, 20000);
      v.addEventListener('click', async e => {
        const b = e.target.closest('[data-act]'); if (!b || !last) return;
        const s = last.topRisk.find(x => x.id === b.dataset.act); if (!s) return;
        b.disabled = true;
        try { await API.create('interventions', { student: s.name, studentId: s.id, campus: s.campus || '', reason: s.reasons.join('; ') || `Risk score ${s.risk}`, owner: 'Counselor', status: 'Open', source: 'Command Center' }); toast('Intervention task created for ' + s.name, 'zap'); sync(); }
        catch (err) { fail(err); b.disabled = false; }
      });
      $('#wf-run', v).onclick = async e => {
        const btn = e.currentTarget, nodes = $$('#mini-wf .wn', v); btn.disabled = true;
        nodes.forEach((x, i) => setTimeout(() => { nodes.forEach((y, j) => { y.classList.toggle('done', j < i); y.classList.toggle('on', j === i); }); }, i * 350));
        try {
          const r = await runWorkflow();
          setTimeout(() => { nodes.forEach(x => { x.classList.remove('on'); x.classList.add('done'); }); }, 1400);
          toast(r.created.length ? `Workflow created ${r.created.length} intervention task(s)` : `Workflow ran: ${r.hit.length} student(s) below threshold, all already have open tasks`, 'zap');
          sync();
        } catch (err) { fail(err); }
        btn.disabled = false;
      };
      $('#mrep', v).onclick = () => monthlyReport();
    }
  };
};

/* Monthly report: compiled from live data and downloaded as a printable HTML file */
async function monthlyReport(d) {
  try {
    if (!d) d = await API.dashboard();
    const inst = (st.settings.institution || {}).name || 'Institution', now = new Date();
    const k = d.kpis, c = d.counts, f = d.fees;
    const row = (a, b) => `<tr><td>${esc(a)}</td><td style="text-align:right"><b>${b}</b></td></tr>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(inst)} · Monthly report</title><style>body{font-family:Segoe UI,Arial,sans-serif;max-width:820px;margin:32px auto;color:#0D1635;padding:0 16px}h1{margin:0}h2{margin-top:28px;border-bottom:2px solid #2B4DF0;padding-bottom:4px}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #E2E7F3;text-align:left}.muted{color:#5C6892}</style></head><body>
    <h1>${esc(inst)}</h1><p class="muted">Performance report · ${now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} · generated ${now.toLocaleString()}${st.campus ? ' · campus: ' + esc(st.campus) : ''}</p>
    <h2>Enrollment</h2><table>${row('Active students', c.students)}${row('Campuses', c.campuses)}${row('Teachers', c.teachers)}${row('Staff', c.staff)}${row('Applications in pipeline', c.applicantsOpen)}</table>
    <h2>Academics & attendance</h2><table>${row('Average attendance', pctTxt(k.attendance))}${row('Days with attendance registers', k.attendanceSessions)}${row('Average GPA', gpaTxt(k.avgGpa))}${row('Students with grades', k.gpaCount)}${row('High-risk students', k.riskCount)}${row('Open intervention tasks', c.openInterventions)}</table>
    <h2>Finance</h2><table>${row('Invoices', k.invoiceCount)}${row('Collected', money(f.paid))}${row('Pending', money(f.pending))}${row('Overdue', money(f.overdue) + ' (' + f.overdueCount + ')')}${row('Collection rate', pctTxt(k.feesCollected))}</table>
    <h2>Operations & safety</h2><table>${row('Buses on route', k.busesTotal ? k.busesOnRoute + ' / ' + k.busesTotal : '—')}${row('Open incidents', k.openIncidents)}${row('Library titles', c.books)}</table>
    <h2>Campus comparison</h2>${d.campusStats.length ? `<table><tr><th>Campus</th><th>Students</th><th>Attendance</th><th>Avg GPA</th><th>Fees</th></tr>${d.campusStats.map(x => `<tr><td>${esc(x.name)}</td><td>${x.students}</td><td>${pctTxt(x.att)}</td><td>${gpaTxt(x.gpa)}</td><td>${pctTxt(x.fees)}</td></tr>`).join('')}</table>` : '<p class="muted">No campuses recorded.</p>'}
    <h2>Students needing attention</h2>${d.topRisk.length ? `<table><tr><th>Student</th><th>Grade</th><th>Risk</th><th>Reasons</th></tr>${d.topRisk.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.grade)}</td><td>${s.risk}</td><td>${esc(s.reasons.join('; '))}</td></tr>`).join('')}</table>` : '<p class="muted">None.</p>'}
    <p class="muted" style="margin-top:32px">Use your browser's Print → Save as PDF to export this report.</p></body></html>`;
    download(`monthly-report-${localISO()}.html`, html, 'text/html');
    toast('Monthly report downloaded', 'dl');
  } catch (e) { fail(e); }
}

/* ===== Live Campus: today's operations from real records ===== */
VIEWS.live = () => ({
  html: `<section class="card rise"><div class="card-h"><div><h3>Live Campus</h3><small>Today's operations, refreshed every 15 seconds from the database</small></div><span class="pill tl r"><i></i>Live</span></div><div class="grid g4" id="lv-k">${loading()}</div></section>
  <div class="split"><section class="card rise" style="--i:2"><div class="card-h"><div><h3>Campuses today</h3><small>Students, registers and visitors per campus</small></div></div><div class="grid g2" id="lv-c">${loading()}</div></section>
  <div style="display:grid;gap:20px;align-content:start"><section class="card rise" style="--i:3"><div class="card-h"><div><h3>Visitors on site</h3><small>Checked in, not yet checked out</small></div><button class="btn sm r" data-route="m18">Check in</button></div><div class="list" id="lv-v">${loading()}</div></section>
  <section class="card rise" style="--i:4"><div class="card-h"><h3>Today's activity</h3></div><div class="list" id="lv-a">${loading()}</div></section></div></div>`,
  init: v => {
    const sync = async () => {
      try {
        const t = localISO();
        const [d, visitors, att, nurse] = await Promise.all([API.dashboard(), API.list('visitors', { 'f.status': 'Checked in', campus: st.campus }), API.list('attendance', { 'f.date': t, campus: st.campus }), API.list('nursevisits', { campus: st.campus })]);
        const nToday = nurse.filter(n => (n.date || (n.createdAt || '').slice(0, 10)) === t);
        $('#lv-k', v).innerHTML = [['Attendance today', d.kpis.attendanceToday, '%', 'clip', 'bl', `${att.length} register(s) submitted`], ['Visitors on site', visitors.length, '', 'badge', 'vi', 'Checked in now'], ['Nurse visits today', nToday.length, '', 'pulse', 'ro', 'Logged in the clinic'], ['Active alerts', d.kpis.openIncidents, '', 'shield', d.kpis.openIncidents ? 'ro' : 'gr', d.kpis.openIncidents ? 'Needs attention' : 'All clear']]
          .map((x, i) => kpiCard(x[0], x[1] == null ? '<span class="muted">—</span>' : num(x[1], { dec: x[2] ? 1 : 0, suf: x[2] }), x[3], x[4], x[5], i + 1)).join('');
        const camps = d.campusStats;
        $('#lv-c', v).innerHTML = camps.length ? camps.map(c => {
          const regs = att.filter(a => a.campus === c.name), recs = regs.flatMap(r => r.records || []), pres = recs.filter(r => r.status !== 'A').length;
          const vis = visitors.filter(x => x.campus === c.name).length, nv = nToday.filter(x => x.campus === c.name).length;
          const p = recs.length ? Math.round(pres / recs.length * 100) : null;
          return `<div class="card" style="padding:16px"><div style="display:flex;align-items:center;gap:14px">${ring(p == null ? 0 : p, { size: 64, color: p == null ? C.b : p < 85 ? C.r : C.g, suf: p == null ? '' : '%', text: p != null })}<div><h3>${esc(c.name)}</h3><small class="note">${c.students} student(s)${c.capacity ? ' · capacity ' + c.capacity : ''}</small></div></div><div style="margin-top:12px">${[['Registers today', regs.length], ['Present today', recs.length ? `${pres} / ${recs.length}` : '—'], ['Visitors on site', vis], ['Nurse visits today', nv]].map(r => `<div class="stat-row"><span class="note">${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div></div>`;
        }).join('') : empty('building', 'No campuses yet', 'Add campuses in Multi-School Management to see per-campus operations.', '<button class="btn sm" data-route="m1">Add campus</button>');
        $('#lv-v', v).innerHTML = visitors.length ? visitors.map(x => `<div class="li">${avatar(x.name)}<div class="tx"><b>${esc(x.name)}</b><small>${esc(x.purpose)}${x.host ? ' · meeting ' + esc(x.host) : ''} · since ${fmtTime(x.createdAt)}</small></div></div>`).join('') : empty('badge', 'No visitors on site', 'Visitors checked in through Student Safety appear here.');
        const acts = d.activities.filter(a => (a.createdAt || '').slice(0, 10) === t || localISO(new Date(a.createdAt)) === t);
        $('#lv-a', v).innerHTML = acts.length ? acts.slice(0, 8).map(actItem).join('') : empty('bell', 'Nothing recorded today', 'Today\'s changes appear here as they happen.');
        countUp($('#lv-k', v)); wireCharts(v);
      } catch (e) { $('#lv-k', v).innerHTML = empty('alert', 'Could not load live data', esc(e.message)); }
    };
    sync(); every(sync, 15000);
  }
});

/* ===== AI School Assistant ===== */
function studentTable(rows) {
  return `<div class="tw" style="margin-top:12px"><table><thead><tr><th>Student</th><th>Grade</th><th>Attendance</th><th>GPA</th><th>Risk</th></tr></thead><tbody>${rows.map((s, i) => `<tr style="--i:${i}"><td><div class="person">${avatar(s.name)}<div><b>${esc(s.name)}</b><small>${esc(s.studentId || '')}</small></div></div></td><td>${esc(s.grade)}</td><td class="num"><b style="${s.att != null && s.att < 85 ? 'color:var(--rose)' : ''}">${pctTxt(s.att)}</b></td><td class="num">${gpaTxt(s.gpa)}</td><td><span class="pill ${riskCls(s.risk)}"><i></i>${riskTxt(s.risk)}${s.risk != null ? ' · ' + s.risk : ''}</span></td></tr>`).join('')}</tbody></table></div>`;
}
VIEWS.copilot = m => {
  return {
    html: `${moduleHead(m)}<div class="split"><section class="card rise chat" style="--i:1"><div class="msgs" id="msgs" aria-live="polite"><div class="m a"><div class="bot">${icon('sparkles', 18)}</div><div class="b"><p><b>Hi, I'm your School Assistant.</b> I answer from your live records: attendance, risk, GPA, enrollment, admissions, fees, transport, individual students, parent summaries and monthly reports.</p></div></div></div><form class="composer" id="cf"><input class="inp" id="cq" placeholder="Ask about your schools…" aria-label="Ask the School Assistant" autocomplete="off" maxlength="500"><button class="btn pri" type="submit">${icon('send', 18)}Ask</button></form></section>
    <section class="card rise" style="--i:2"><div class="card-h"><div><h3>Try asking</h3><small>Tap a prompt</small></div></div><div style="display:grid;gap:10px" id="prompts">${loading()}</div><p class="note" style="margin-top:16px">Answers are computed by a rule-based engine over your MongoDB records. No data leaves your server.</p></section></div>${featureGrid(m, 'What the assistant can do')}`,
    init: async v => {
      const msgs = $('#msgs', v);
      const bot = html => { const d = document.createElement('div'); d.className = 'm a'; d.innerHTML = `<div class="bot">${icon('sparkles', 18)}</div><div class="b">${html}</div>`; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return $('.b', d); };
      const students = await API.students().catch(() => []);
      const ex = students[0] ? students[0].name : null;
      const prompts = ['Show students with attendance below 85%', 'How many students are at academic risk?', 'How many students are enrolled?', 'Generate a monthly performance report', 'What is our fee collection status?'].concat(ex ? [`Parent summary for ${ex}`] : []);
      $('#prompts', v).innerHTML = prompts.map(p => `<button class="chip" data-p="${esc(p)}" style="border-radius:14px;line-height:1.4;text-align:start">${icon('sparkles', 16)}<span>${esc(p)}</span></button>`).join('');
      const ask = async q => {
        q = q.trim(); if (!q) return;
        const u = document.createElement('div'); u.className = 'm u'; u.innerHTML = `<div class="b">${esc(q)}</div>`; msgs.appendChild(u);
        const b = bot('<div class="typing"><i></i><i></i><i></i></div>');
        try {
          const res = await API.req('POST', '/api/copilot', { query: q });
          b.innerHTML = `<p>${res.text}</p>`;
          if (res.type === 'table' && res.students && res.students.length) {
            b.insertAdjacentHTML('beforeend', studentTable(res.students) + `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri" data-int>${icon('zap', 16)}Create intervention tasks</button><button class="btn sm" data-exp>${icon('dl', 16)}Export CSV</button></div>`);
            $('[data-exp]', b).onclick = () => { download(`assistant-${localISO()}.csv`, toCSV(['Name', 'Student ID', 'Grade', 'Campus', 'Attendance %', 'GPA', 'Risk'], res.students.map(s => [s.name, s.studentId, s.grade, s.campus, s.att, s.gpa, s.risk])), 'text/csv'); toast('CSV downloaded', 'dl'); };
            $('[data-int]', b).onclick = async e => {
              e.currentTarget.disabled = true;
              try { const open = await API.list('interventions'); let n = 0; for (const s of res.students) { if (open.some(i => i.studentId === s.id && i.status !== 'Closed')) continue; await API.create('interventions', { student: s.name, studentId: s.id, campus: s.campus || '', reason: (s.reasons || []).join('; ') || 'Flagged by School Assistant', owner: 'Counselor', status: 'Open', source: 'School Assistant' }); n++; } toast(n ? `${n} intervention task(s) created` : 'All listed students already have open tasks', 'zap'); }
              catch (err) { fail(err); }
            };
          } else if (res.type === 'parent_summary') {
            b.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px;background:var(--brand-soft);border-color:transparent"><p style="line-height:1.7">${esc(res.summary)}</p><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri" data-log>${icon('mail', 16)}Log as message to ${esc(res.guardian || 'guardian')}</button><button class="btn sm" data-copy>${icon('file', 16)}Copy</button></div></div>`);
            $('[data-copy]', b).onclick = () => navigator.clipboard.writeText(res.summary).then(() => toast('Summary copied')).catch(() => toast('Copy failed', 'alert'));
            $('[data-log]', b).onclick = async e => { e.currentTarget.disabled = true; try { await API.create('messages', { title: 'Progress summary', audience: res.guardian || 'Guardian', channel: 'Email', body: res.summary, status: 'Logged', studentId: res.studentId }); toast('Logged in Smart Communication', 'mail'); } catch (err) { fail(err); } };
          } else if (res.type === 'report') {
            b.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="tone-bl" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center">${icon('file', 24)}</span><div style="flex:1"><b>Monthly performance report</b><div class="note">${res.report.counts.students} students · ${res.report.kpis.invoiceCount} invoices · ${res.report.topRisk.length} flagged</div></div><button class="btn sm pri" data-dl>${icon('dl', 16)}Download</button></div></div>`);
            $('[data-dl]', b).onclick = () => monthlyReport(res.report);
          }
        } catch (e) { b.innerHTML = `<p>Sorry, I could not answer that: ${esc(e.message)}</p>`; }
        msgs.scrollTop = msgs.scrollHeight;
      };
      $('#cf', v).onsubmit = e => { e.preventDefault(); const i = $('#cq', v); ask(i.value); i.value = ''; };
      v.addEventListener('click', e => { const p = e.target.closest('[data-p]'); if (p) ask(p.dataset.p); });
    }
  };
};

/* ===== Student Information System ===== */
const STUDENT_FIELDS = [
  { k: 'name', l: 'Full name', req: true, ph: 'Student full name' },
  { k: 'studentId', l: 'Student ID', ph: 'Leave blank to auto-generate' },
  { k: 'grade', l: 'Grade', t: 'select', o: GRADES, req: true },
  { k: 'section', l: 'Section / class', ph: 'e.g. A' },
  { k: 'campus', l: 'Campus', o: 'campuses' },
  { k: 'status', l: 'Status', o: ['Active', 'Transferred', 'Withdrawn', 'Graduated'], def: 'Active', req: true },
  { k: 'dob', l: 'Date of birth', t: 'date' },
  { k: 'gender', l: 'Gender', o: ['Female', 'Male', 'Other', 'Prefer not to say'] },
  { k: 'admissionDate', l: 'Admission date', t: 'date', def: () => localISO() },
  { k: 'previousSchool', l: 'Previous school' },
  { k: 'guardian', l: 'Parent / guardian name' },
  { k: 'relation', l: 'Relation', o: ['Mother', 'Father', 'Guardian', 'Other'] },
  { k: 'guardianPhone', l: 'Guardian phone', t: 'tel' },
  { k: 'guardianEmail', l: 'Guardian email', t: 'email' },
  { k: 'emergencyContact', l: 'Emergency contact (name & phone)' },
  { k: 'address', l: 'Home address' },
  { k: 'transport', l: 'Bus', o: 'buses' },
  { k: 'language', l: 'Home language' },
  { k: 'allergies', l: 'Allergies', ph: 'e.g. Peanuts (severe)' },
  { k: 'medications', l: 'Medications' },
  { k: 'immunized', l: 'Immunizations up to date', o: ['Yes', 'No', 'Unknown'] },
  { k: 'gpa', l: 'Prior GPA (0–4)', t: 'number', min: 0, max: 4, step: '0.01', help: 'Used until grades are entered in the Gradebook' },
  { k: 'authorizedPickup', l: 'Authorized pickup (comma separated)', t: 'list', full: true },
  { k: 'notes', l: 'Notes (discipline, support needs…)', t: 'textarea', full: true }
];
const pickupVal = s => Array.isArray(s.authorizedPickup) ? s.authorizedPickup.join(', ') : (s.authorizedPickup || '');
function editStudent(s, done) {
  const vals = s ? { ...s, authorizedPickup: pickupVal(s), gpa: s.gpaManual == null ? '' : s.gpaManual } : {};
  return formModal({
    title: s ? 'Edit student' : 'Add student', sub: 'Saved to the student collection', fields: STUDENT_FIELDS, values: vals, submit: s ? 'Save changes' : 'Add student',
    onSubmit: async x => { if (x.gpa === '') delete x.gpa; const r = s ? await API.update('students', s.id, x) : await API.create('students', x); toast(`${x.name} ${s ? 'updated' : 'added'}`); done && done(r); }
  });
}
VIEWS.sis = m => {
  let sort = 'name', dir = 1, q = '', gr = 'all', status = 'Active', list = [];
  const rows = () => list.filter(s => (status === 'all' || (s.status || 'Active') === status) && (gr === 'all' || (gr === 'hs' ? gradeNum(s.grade) >= 9 : gr === 'ms' ? gradeNum(s.grade) >= 6 && gradeNum(s.grade) <= 8 : gradeNum(s.grade) <= 5)) && (String(s.name) + ' ' + (s.studentId || '') + ' ' + (s.guardian || '')).toLowerCase().includes(q))
    .sort((a, b) => { const x = sort === 'grade' ? gradeNum(a.grade) : a[sort], y = sort === 'grade' ? gradeNum(b.grade) : b[sort]; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * dir; });
  const body = () => { const r = rows(); return r.length ? r.map((s, i) => `<tr class="click" data-sid="${s.id}" style="--i:${Math.min(i, 20)}"><td><div class="person">${avatar(s.name)}<div><b>${esc(s.name)}</b><small>${esc(s.studentId)}${s.status && s.status !== 'Active' ? ' · ' + esc(s.status) : ''}</small></div></div></td><td>${esc(s.grade)}${s.section ? '-' + esc(s.section) : ''}</td><td class="hide-m">${esc(s.campus || '—')}</td><td>${s.att == null ? '<span class="muted">—</span>' : `<div style="display:flex;gap:10px;align-items:center"><b class="num">${s.att}%</b><div class="bar-s" style="width:70px"><i style="width:${s.att}%"></i></div></div>`}</td><td class="num">${gpaTxt(s.gpa)}</td><td><span class="pill ${riskCls(s.risk)}"><i></i>${riskTxt(s.risk)}</span></td></tr>`).join('')
    : `<tr><td colspan="6">${list.length ? empty('search', 'No students match', 'Try a different search or filter.') : empty('users', 'No students yet', 'Add your first student or import a CSV file.', `<button class="btn sm pri" data-add>${icon('plus', 16)}Add student</button>`)}</td></tr>`; };
  return {
    html: `${moduleHead(m, `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-add>${icon('plus', 18)}Add student</button><button class="btn" id="sis-imp">${icon('upload', 18)}Import CSV</button><button class="btn" id="sis-exp">${icon('dl', 18)}Export CSV</button></div>`)}
    <div class="grid g4" id="sis-k">${loading()}</div>
    <section class="card rise" style="--i:1"><div class="card-h"><div class="tools"><label class="sr" for="sq">Search students</label><input class="inp" id="sq" placeholder="Search name, ID or guardian"><div class="tabs" id="sg"><button class="tab on" data-g="all">All grades</button><button class="tab" data-g="hs">9–12</button><button class="tab" data-g="ms">6–8</button><button class="tab" data-g="el">KG–5</button></div><select class="sel" id="sst" aria-label="Status filter"><option value="Active">Active</option><option value="all">All statuses</option><option>Transferred</option><option>Withdrawn</option><option>Graduated</option></select></div><span class="note">Click a row to open the profile</span></div>
    <div class="tw"><table><thead><tr><th class="s" data-s="name">Student</th><th class="s" data-s="grade">Grade</th><th class="hide-m">Campus</th><th class="s" data-s="att">Attendance</th><th class="s" data-s="gpa">GPA</th><th class="s" data-s="risk">Risk</th></tr></thead><tbody id="sb">${loading()}</tbody></table></div></section>${featureGrid(m, 'Profile capabilities')}`,
    init: v => {
      const rd = () => { $('#sb', v).innerHTML = body(); };
      const load = async () => {
        try { list = await API.students(); } catch (e) { $('#sb', v).innerHTML = `<tr><td colspan="6">${empty('alert', 'Could not load students', esc(e.message))}</td></tr>`; return; }
        const act = list.filter(s => (s.status || 'Active') === 'Active');
        $('#sis-k', v).innerHTML = [['Active students', act.length, 'users', 'bl'], ['With attendance data', act.filter(s => s.att != null).length, 'clip', 'tl'], ['High risk', act.filter(s => s.risk != null && s.risk >= 60).length, 'alert', 'ro'], ['Inactive records', list.length - act.length, 'folder', 'vi']].map((x, i) => kpiCard(x[0], num(x[1]), x[2], x[3], '', i + 1)).join('');
        countUp($('#sis-k', v)); rd();
      };
      load();
      $('#sq', v).oninput = e => { q = e.target.value.toLowerCase(); rd(); };
      $('#sst', v).onchange = e => { status = e.target.value; rd(); };
      $$('#sg .tab', v).forEach(t => t.onclick = () => { $$('#sg .tab', v).forEach(x => x.classList.remove('on')); t.classList.add('on'); gr = t.dataset.g; rd(); });
      $$('th.s', v).forEach(t => t.onclick = () => { const k = t.dataset.s; dir = sort === k ? -dir : (k === 'name' || k === 'grade' ? 1 : -1); sort = k; rd(); });
      v.addEventListener('click', e => {
        if (e.target.closest('[data-add]')) editStudent(null, load);
        const r = e.target.closest('[data-sid]'); if (r) profile(list.find(x => x.id === r.dataset.sid), load);
      });
      $('#sis-exp', v).onclick = () => {
        if (!list.length) return toast('No students to export', 'alert');
        const keys = STUDENT_FIELDS.map(f => f.k);
        download(`students-${localISO()}.csv`, toCSV([...keys, 'attendancePct', 'computedGpa', 'risk'], list.map(s => [...keys.map(k => k === 'gpa' ? s.gpaManual : s[k]), s.att, s.gpa, s.risk])), 'text/csv');
        toast(`Exported ${list.length} student record(s)`, 'dl');
      };
      $('#sis-imp', v).onclick = async () => {
        const ok = await confirmBox(`Import students from a CSV file with a header row. Recognised columns: <b>${STUDENT_FIELDS.map(f => f.k).join(', ')}</b>. Required: name, grade. Use the Export CSV file as a template.`, 'Choose file', false);
        if (!ok) return;
        const file = await pickFile('.csv,text/csv'); if (!file) return;
        const rowsIn = parseCSV(await file.text()); if (rowsIn.length < 2) return toast('The file has no data rows', 'alert');
        const head = rowsIn[0].map(h => h.trim()), valid = STUDENT_FIELDS.map(f => f.k);
        let ok2 = 0; const errs = [];
        for (let i = 1; i < rowsIn.length; i++) {
          const o = {}; head.forEach((h, j) => { if (valid.includes(h) && rowsIn[i][j] !== undefined && rowsIn[i][j].trim() !== '') o[h] = rowsIn[i][j].trim(); });
          if (o.authorizedPickup) o.authorizedPickup = o.authorizedPickup.split(/[;,]/).map(x => x.trim()).filter(Boolean);
          if (o.gpa !== undefined) o.gpa = Number(o.gpa);
          if (!o.status) o.status = 'Active';
          try { await API.create('students', o); ok2++; } catch (e) { errs.push(`Row ${i + 1}: ${e.message}`); }
        }
        toast(`Imported ${ok2} student(s)${errs.length ? `, ${errs.length} failed` : ''}`, errs.length ? 'alert' : 'check');
        if (errs.length) openModal(`${modalHead('Import report')}<div class="list" style="margin-top:10px">${errs.slice(0, 50).map(x => `<div class="li"><div class="tx"><small>${esc(x)}</small></div></div>`).join('')}</div>`);
        load();
      };
    }
  };
};

function profile(s, reload) {
  if (!s) return;
  openDrawer(`<div style="display:flex;align-items:center;gap:14px"><span class="av lg" style="background:${AVC[(s.name.charCodeAt(0) + s.name.length) % AVC.length]}">${esc(initials(s.name))}</span><div style="flex:1;min-width:0"><h2 style="font-size:1.4rem">${esc(s.name)}</h2><span class="note">${esc(s.studentId)} · Grade ${esc(s.grade)}${s.section ? '-' + esc(s.section) : ''}${s.campus ? ' · ' + esc(s.campus) : ''}</span></div><button class="icon-btn" data-edit aria-label="Edit student">${icon('edit', 18)}</button><button class="icon-btn" data-del aria-label="Delete student">${icon('trash', 18)}</button><button class="icon-btn" data-close aria-label="Close profile">${icon('x', 18)}</button></div>
  <div class="idc" id="idc"><div style="display:flex;justify-content:space-between;align-items:flex-start;height:100%;gap:10px"><div style="display:grid;align-content:space-between;height:100%"><div><div style="font:800 .72rem var(--font-b);letter-spacing:.14em;opacity:.85">${esc(((st.settings.institution || {}).name || 'Student ID').toUpperCase())}</div><div style="font:700 1.5rem var(--font-d);margin-top:10px;line-height:1.1">${esc(s.name)}</div></div><div style="font-size:.8rem;opacity:.9">${esc(s.studentId)}<br>Grade ${esc(s.grade)} · ${esc(s.status || 'Active')}</div></div>${qrImg('STUDENT:' + s.studentId, 84)}</div></div>
  <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:10px">${[['Attendance', pctTxt(s.att), 'tl', s.attSessions ? s.attSessions + ' register(s)' : 'not recorded'], ['GPA', gpaTxt(s.gpa), 'bl', s.gpaSource === 'gradebook' ? 'from gradebook' : s.gpaSource === 'manual' ? 'prior GPA' : 'not recorded'], ['Risk score', s.risk == null ? '—' : s.risk, s.risk == null ? 'bl' : riskCls(s.risk) === 'hi' ? 'ro' : riskCls(s.risk) === 'md' ? 'am' : 'gr', riskTxt(s.risk)]].map(x => `<div class="card" style="padding:14px;text-align:center"><b class="tone-${x[2]}" style="font:700 1.5rem var(--font-d);background:none">${x[1]}</b><div class="note">${x[0]} · ${x[3]}</div></div>`).join('')}</div>
  <div class="tabs" id="dt"><button class="tab on" data-t="o">Overview</button><button class="tab" data-t="a">Attendance</button><button class="tab" data-t="g">Grades</button><button class="tab" data-t="m">Medical</button><button class="tab" data-t="t">Timeline</button><button class="tab" data-t="d">Documents</button></div><div id="dc"></div>`, d => {
    const c = $('#idc', d); c.onmousemove = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`; }; c.onmouseleave = () => c.style.transform = '';
    const li = (label, value, ic, tone = 'bl') => `<div class="li"><div class="ic-b tone-${tone}">${icon(ic, 18)}</div><div class="tx"><small>${label}</small><b>${value ? esc(value) : '<span class="muted">Not recorded</span>'}</b></div></div>`;
    const tabs = {
      o: async () => `<div class="list">${li('Guardian', [s.guardian, s.relation].filter(Boolean).join(' · '), 'users')}${li('Guardian phone', s.guardianPhone, 'phone')}${li('Guardian email', s.guardianEmail, 'mail')}${li('Emergency contact', s.emergencyContact, 'alert', 'ro')}${li('Address', s.address, 'home')}${li('Bus', s.transport, 'bus', 'tl')}${li('Home language', s.language, 'globe')}${li('Date of birth', s.dob ? fmtDate(s.dob) : '', 'cal')}${li('Admission date', s.admissionDate ? fmtDate(s.admissionDate) : '', 'file')}${li('Previous school', s.previousSchool, 'building')}${li('Authorized pickup', pickupVal(s), 'shield', 'vi')}${li('Notes', s.notes, 'file', 'am')}</div>`,
      a: async () => s.attHistory && s.attHistory.length ? `<div class="list">${s.attHistory.map(h => `<div class="li"><div class="ic-b tone-${h.status === 'A' ? 'ro' : h.status === 'L' ? 'am' : 'gr'}">${h.status}</div><div class="tx"><b>${fmtDate(h.date)}</b><small>${esc(h.classLabel)}</small></div></div>`).join('')}</div>` : empty('clip', 'No attendance recorded', 'Registers submitted from the Teacher Dashboard appear here.'),
      g: async () => s.subjects && s.subjects.length ? `<div class="list">${s.subjects.map(x => `<div class="li"><span class="grade ${x.letter}">${x.letter}</span><div class="tx"><b>${esc(x.subject)}</b><small>${esc(x.book)} · ${x.total}%</small></div></div>`).join('')}</div>` : empty('clip', 'No grades yet', 'Add this student to a gradebook to record scores.'),
      m: async () => { const visits = (await API.list('nursevisits')).filter(n => n.studentId === s.id || n.student === s.name); return `<div class="list">${li('Allergies', s.allergies, 'pulse', s.allergies ? 'ro' : 'gr')}${li('Medications', s.medications, 'pulse')}${li('Immunizations up to date', s.immunized, 'shield', s.immunized === 'Yes' ? 'gr' : 'am')}</div><h3 style="font-size:.95rem;margin:14px 0 6px">Nurse visits (${visits.length})</h3>${visits.length ? `<div class="list">${visits.map(n => `<div class="li"><div class="ic-b tone-ro">${icon('pulse', 18)}</div><div class="tx"><b>${esc(n.reason)}</b><small>${fmtDate(n.date || n.createdAt)} · ${esc(n.outcome || '')}</small></div></div>`).join('')}</div>` : '<p class="note">No visits logged.</p>'}`; },
      t: async () => { const acts = (await API.list('activities')).filter(a => a.ref && a.ref.id === s.id); return acts.length ? `<div class="list">${acts.map(actItem).join('')}</div>` : empty('clock', 'No timeline events', 'Changes to this record will appear here.'); },
      d: async () => { const docs = (await API.list('documents')).filter(x => x.ownerId === s.id || x.owner === s.name); return `${docs.length ? `<div class="list">${docs.map(x => `<div class="li"><div class="ic-b tone-vi">${icon('file', 18)}</div><div class="tx"><b>${esc(x.title)}</b><small>${esc(x.category || '')} · ${esc(x.status || '')}</small></div></div>`).join('')}</div>` : empty('folder', 'No documents recorded', 'Register documents for this student in Document Management.')}<button class="btn sm" data-route="m29" style="margin-top:10px">${icon('folder', 16)}Open Document Management</button>`; }
    };
    const dr = async k => { $('#dc', d).innerHTML = loading(); try { $('#dc', d).innerHTML = await tabs[k](); } catch (e) { $('#dc', d).innerHTML = empty('alert', 'Could not load', esc(e.message)); } };
    dr('o');
    $$('#dt .tab', d).forEach(t => t.onclick = () => { $$('#dt .tab', d).forEach(x => x.classList.remove('on')); t.classList.add('on'); dr(t.dataset.t); });
    $('[data-edit]', d).onclick = () => editStudent(s, () => reload && reload());
    $('[data-del]', d).onclick = async () => { if (!(await confirmBox(`Delete <b>${esc(s.name)}</b> (${esc(s.studentId)}) permanently? Consider setting the status to Withdrawn or Transferred instead to keep the record.`))) return; try { await API.remove('students', s.id); toast('Student deleted'); reload && reload(); } catch (e) { fail(e); } };
  });
}

/* ===== Admissions pipeline ===== */
const ADM_STAGES = ['Applied', 'Screening', 'Interview', 'Entrance test', 'Committee', 'Offer sent', 'Enrolled', 'Waitlist'];
const ADM_FIELDS = [
  { k: 'name', l: 'Applicant name', req: true }, { k: 'grade', l: 'Applying for grade', t: 'select', o: GRADES, req: true },
  { k: 'campus', l: 'Campus', o: 'campuses' }, { k: 'dob', l: 'Date of birth', t: 'date' },
  { k: 'guardian', l: 'Parent / guardian' }, { k: 'guardianPhone', l: 'Guardian phone', t: 'tel' }, { k: 'guardianEmail', l: 'Guardian email', t: 'email' },
  { k: 'previousSchool', l: 'Previous school' }, { k: 'score', l: 'Assessment score (0–100)', t: 'number', min: 0, max: 100 },
  { k: 'interviewDate', l: 'Interview date', t: 'date' }, { k: 'feePaid', l: 'Application fee', o: ['Paid', 'Unpaid', 'Waived'] },
  { k: 'notes', l: 'Notes', t: 'textarea' }
];
VIEWS.adm = m => {
  let ap = [];
  const card = (a, i) => `<div class="kc" draggable="true" data-id="${a.id}" style="animation-delay:${i * 40}ms"><div class="person">${avatar(a.name)}<div><b>${esc(a.name)}</b><small>Grade ${esc(a.grade)}${a.campus ? ' · ' + esc(a.campus) : ''}</small></div></div>${a.score != null && a.score !== '' ? `<div style="display:flex;align-items:center;gap:8px"><div class="bar-s" style="flex:1"><i style="width:${a.score}%"></i></div><b class="num" style="font-size:.8rem">${a.score}</b></div>` : '<small>No score yet</small>'}<div class="acts"><button class="btn sm ghost" data-open="${a.id}">Open</button>${(a.stage || 0) === 6 && !a.studentId ? `<button class="btn sm" data-enroll="${a.id}">${icon('users', 14)}Create student</button>` : ''}</div></div>`;
  const draw = () => ADM_STAGES.map((c, ci) => { const items = ap.filter(a => (a.stage || 0) === ci); return `<div class="col" data-c="${ci}"><h4>${c}<span class="pill bl">${items.length}</span></h4>${items.map(card).join('') || '<small class="note" style="text-align:center;padding:10px">Drop here</small>'}</div>`; }).join('');
  const kpis = () => { const offers = ap.filter(a => a.stage === 5).length, enr = ap.filter(a => a.stage === 6).length; return [['Applications', ap.length, 'file', 'bl'], ['In interview / test', ap.filter(a => a.stage === 2 || a.stage === 3).length, 'users', 'vi'], ['Offers sent', offers, 'mail', 'tl'], ['Offer acceptance', offers + enr ? Math.round(enr / (offers + enr) * 100) : null, 'trophy', 'gr']].map((x, i) => kpiCard(x[0], x[1] == null ? '<span class="muted">—</span>' : num(x[1], { suf: i === 3 ? '%' : '' }), x[2], x[3], i === 3 ? 'Enrolled ÷ (offers + enrolled)' : '', i + 1)).join(''); };
  return {
    html: `${moduleHead(m, `<button class="btn pri" id="newapp">${icon('plus', 18)}New application</button>`)}
    <div class="grid g4" id="funnel">${loading()}</div>
    <section class="card rise" style="--i:5"><div class="card-h"><div><h3>Admission pipeline</h3><small>Drag a card between stages. Each move is saved and recorded in the activity log.</small></div><button class="btn sm r" id="adm-exp">${icon('dl', 16)}Export CSV</button></div><div class="kan" id="kan">${loading()}</div></section>${featureGrid(m)}`,
    init: v => {
      const kan = $('#kan', v); let drag = null;
      const render = () => { $('#funnel', v).innerHTML = kpis(); countUp($('#funnel', v)); kan.innerHTML = ap.length ? draw() : empty('file', 'No applications yet', 'Record the first application to start the pipeline.', `<button class="btn sm pri" data-new>${icon('plus', 16)}New application</button>`); rewire(); };
      const load = async () => { try { ap = (await API.list('admissions', { campus: st.campus })).map(a => ({ ...a, stage: Number(a.stage) || 0 })); render(); } catch (e) { kan.innerHTML = empty('alert', 'Could not load applications', esc(e.message)); } };
      const rewire = () => {
        $$('.kc', kan).forEach(k => { k.ondragstart = e => { drag = k.dataset.id; k.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); }; k.ondragend = () => k.classList.remove('drag'); });
        $$('.col', kan).forEach(c => {
          c.ondragover = e => { e.preventDefault(); c.classList.add('over'); };
          c.ondragleave = () => c.classList.remove('over');
          c.ondrop = async e => {
            e.preventDefault(); c.classList.remove('over');
            const a = ap.find(x => x.id === drag); if (!a) return;
            const to = +c.dataset.c; if (to === a.stage) return;
            const prev = a.stage; a.stage = to; render();
            try { await API.update('admissions', a.id, { stage: to, _log: `Application moved to ${ADM_STAGES[to]}: ${a.name}` }); toast(`${a.name} → ${ADM_STAGES[to]}`, to === 5 ? 'mail' : 'check'); }
            catch (err) { a.stage = prev; render(); fail(err); }
          };
        });
      };
      const newApp = () => formModal({ title: 'New application', fields: ADM_FIELDS, submit: 'Save application', onSubmit: async x => { await API.create('admissions', { ...x, stage: 0 }); toast('Application saved for ' + x.name, 'file'); load(); } });
      $('#newapp', v).onclick = newApp;
      v.addEventListener('click', async e => {
        if (e.target.closest('[data-new]')) newApp();
        const o = e.target.closest('[data-open]');
        if (o) {
          const a = ap.find(x => x.id === o.dataset.open);
          openModal(`${modalHead(esc(a.name), `Grade ${esc(a.grade)} · ${ADM_STAGES[a.stage]} · received ${fmtDate(a.createdAt)}`)}<div class="list" style="margin-top:12px">${ADM_FIELDS.slice(2).map(f => `<div class="li"><div class="tx"><small>${f.l}</small><b>${a[f.k] !== undefined && a[f.k] !== '' ? esc(f.t === 'date' ? fmtDate(a[f.k]) : a[f.k]) : '<span class="muted">—</span>'}</b></div></div>`).join('')}</div><div class="mft"><button class="btn dng" data-del>${icon('trash', 16)}Delete</button><span class="spacer"></span><button class="btn pri" data-ed>${icon('edit', 16)}Edit</button></div>`, md => {
            $('[data-ed]', md).onclick = () => formModal({ title: 'Edit application', fields: ADM_FIELDS, values: a, onSubmit: async x => { await API.update('admissions', a.id, x); toast('Application updated'); load(); } });
            $('[data-del]', md).onclick = async () => { if (await confirmBox(`Delete the application from <b>${esc(a.name)}</b>?`)) { try { await API.remove('admissions', a.id); toast('Application deleted'); load(); } catch (err) { fail(err); } } };
          });
        }
        const en = e.target.closest('[data-enroll]');
        if (en) {
          const a = ap.find(x => x.id === en.dataset.enroll); en.disabled = true;
          try { const s = await API.create('students', { name: a.name, grade: a.grade, campus: a.campus || '', dob: a.dob || '', guardian: a.guardian || '', guardianPhone: a.guardianPhone || '', guardianEmail: a.guardianEmail || '', previousSchool: a.previousSchool || '', status: 'Active', admissionDate: localISO() }); await API.update('admissions', a.id, { studentId: s.id, _log: `Enrollment completed: ${a.name} added to SIS` }); toast(`${a.name} added to the Student Information System`, 'users'); load(); }
          catch (err) { fail(err); en.disabled = false; }
        }
      });
      $('#adm-exp', v).onclick = () => { if (!ap.length) return toast('Nothing to export', 'alert'); download(`admissions-${localISO()}.csv`, toCSV(['Stage', ...ADM_FIELDS.map(f => f.k), 'received'], ap.map(a => [ADM_STAGES[a.stage], ...ADM_FIELDS.map(f => a[f.k]), a.createdAt])), 'text/csv'); };
      load();
    }
  };
};
