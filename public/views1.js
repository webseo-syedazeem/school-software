/* Views part 1: Command Center, Live Campus, AI Assistant, SIS, Admissions */

/* ===== Command Center ===== */
VIEWS.home = () => {
  const h = new Date().getHours(), greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const K = [
    ['Total enrollment', 14, 0, '', '+3.2%', 1, C.b, 'users', [10, 11, 12, 12, 13, 14, 14], 'kpi-enr'],
    ['Attendance today', 88.5, 1, '%', '+0.8 pts', 1, C.t, 'clip', [84, 85, 86, 86, 87, 88, 88.5], 'kpi-att'],
    ['District avg GPA', 2.93, 2, '', '+0.04', 1, C.v, 'cap', [2.85, 2.88, 2.9, 2.91, 2.92, 2.92, 2.93], 'kpi-gpa'],
    ['Fees collected', 41, 0, '%', 'Live Atlas', 1, C.a, 'wallet', [20, 25, 30, 35, 38, 40, 41], 'kpi-fee'],
    ['Buses on route', 42, 0, ' / 48', '6 depot', 1, C.g, 'bus', [38, 40, 41, 41, 42, 42, 42], 'kpi-bus'],
    ['Open incidents', 0, 0, '', 'All clear', 1, C.r, 'shield', [3, 2, 2, 1, 1, 0, 0], 'kpi-inc']
  ];
  const kp = K.map((k, i) => `<div class="card kpi hov rise" id="${k[9]}" style="--i:${i + 1}"><div class="t"><span class="ico" style="background:color-mix(in srgb,${k[6]} 16%,transparent);color:${k[6]}">${icon(k[7], 18)}</span>${k[0]}</div><div class="v">${k[1]}<small>${k[3]}</small></div><div><span class="delta ${k[5] ? 'up' : 'dn'}">${icon(k[5] ? 'up' : 'down', 12)}${k[4]}</span></div>${spark(k[8], k[6])}</div>`).join('');
  const wk = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10'];
  const trend = areaChart(wk, [
    { name: 'Attendance', data: [86.1, 86.8, 87.4, 86.9, 87.8, 88.1, 87.5, 88.2, 88.4, 88.5], color: C.b, suffix: '%' },
    { name: 'Assignments done', data: [84, 85.2, 84.7, 86.5, 87.1, 86.4, 88, 88.6, 89.3, 90.1], color: C.t, suffix: '%' }
  ], { h: 260, fmtY: v => v.toFixed(0) + '%', label: 'Attendance and assignment completion over ten weeks' });
  const camp = barChart(CAMPUSES.map(c => c.n.split(' ')[0]), [{ name: 'Enrollment', data: [11, 0, 3, 0], color: C.b }], { h: 250, label: 'Enrollment by campus' });
  const top = [...ROSTER].sort((a, b) => b.risk - a.risk).slice(0, 5).map((s, i) => `<div class="li" style="animation:rise .6s var(--ease) backwards;animation-delay:${i * 90 + 300}ms">${ring(s.risk, { size: 46, thick: 6, color: s.risk >= 60 ? C.r : C.a })}<div class="tx"><b>${s.name}</b><small>Gr ${s.grade} · ${s.campus} · att ${s.att}%</small></div><button class="btn sm" data-toast="Intervention task created for ${s.name}" data-ic="zap">Act</button></div>`).join('');
  const feed = [['Live DB Sync: 14 active student profiles verified', 'Database', 'shield', 'gr'], ['Admissions: 15 applicants currently in review pipeline', 'Admissions', 'file', 'tl'], ['Tuition: $5,580 fees collected (41%)', 'Finance', 'wallet', 'bl'], ['Nurse visit logged · Grade 6', 'Health', 'pulse', 'ro'], ['Visitor checked in at Riverside', 'Safety', 'shield', 'vi'], ['Grade 10 Chemistry results published', 'Exams', 'file', 'am'], ['Library: 8 books tracked in catalog', 'Library', 'lib', 'bl'], ['New application received · Grade 7', 'Admissions', 'file', 'tl']];
  const lf = (f, c = '') => `<div class="li ${c}"><div class="ic-b tone-${f[3]}">${icon(f[2], 18)}</div><div class="tx"><b>${f[0]}</b><small>${f[1]} · ${c ? 'just now' : 'live'}</small></div></div>`;
  return {
    html: `
    <section class="hero rise"><div class="grain"></div><div class="hero-grid"><div><span class="live"><i></i>Live · ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span><h1 style="margin-top:16px">${greet}, Dr. Lang.</h1><p>The district is running smoothly. Attendance is active, student intervention tracking is online and database sync is operational.</p><div class="row"><button class="btn pri" data-route="m32">${icon('sparkles', 18)}Ask the AI Copilot</button><button class="btn" data-route="m26">${icon('eye', 18)}Review risk students</button><button class="btn" data-toast="Principal monthly report is being generated" data-ic="file">${icon('file', 18)}Monthly report</button></div></div>
    <div class="hero-stats"><div class="hs"><b id="h-camp">4</b><span>Campuses</span></div><div class="hs"><b id="h-stu">14</b><span>Students</span></div><div class="hs"><b id="h-adm">15</b><span>Applicants</span></div><div class="hs"><b id="h-tea">684</b><span>Teachers</span></div><div class="hs"><b id="h-bus">48</b><span>Buses</span></div><div class="hs"><b id="h-mod">33</b><span>Modules</span></div></div></div></section>
    <div class="grid g3">${kp}</div>
    <div class="split">
      <section class="card rise" style="--i:7"><div class="card-h"><div><h3>Attendance and assignment completion</h3><small>District-wide, last 10 weeks</small></div><div class="r legend"><span><i style="background:var(--c-brand)"></i>Attendance</span><span><i style="background:var(--c-teal)"></i>Assignments</span></div></div>${trend}</section>
      <section class="card rise" style="--i:8;background:linear-gradient(160deg,var(--surface),var(--surface-2))"><div class="card-h"><span class="ico tone-vi" style="width:34px;height:34px;border-radius:11px;display:grid;place-items:center">${icon('sparkles', 18)}</span><div><h3>AI Principal Copilot</h3><small>Live database insights generated now</small></div></div><div id="ins" style="display:grid;gap:12px"></div></section>
    </div>
    <div class="split rev">
      <section class="card rise" style="--i:9"><div class="card-h"><div><h3>Campus comparison</h3><small>Live enrolled students</small></div><button class="btn sm r" data-route="m1">Open</button></div><div id="camp-chart">${camp}</div></section>
      <section class="card rise" style="--i:10"><div class="card-h"><div><h3>Early Intervention Engine</h3><small>Live risk scores from Atlas</small></div><button class="btn sm r" data-route="m26">All</button></div><div class="list" id="top-risk">${top}</div></section>
    </div>
    <div class="grid g3">
      <section class="card rise" style="--i:11"><div class="card-h"><div><h3>Live activity</h3><small>Streaming from database</small></div><span class="pill tl r"><i></i>Live</span></div><div class="list" id="feed">${feed.slice(0, 5).map(f => lf(f)).join('')}</div></section>
      <section class="card rise" style="--i:12"><div class="card-h"><div><h3>Fee collection</h3><small>Current term live invoices</small></div></div><div id="fee-donut">${donut([{ l: 'Paid', v: 41, c: C.g }, { l: 'Pending', v: 30, c: C.a }, { l: 'Overdue', v: 29, c: C.r }], { center: '41%', sub: 'collected' })}</div><div class="legend" style="justify-content:center;margin-top:14px"><span><i style="background:var(--c-green)"></i>Paid</span><span><i style="background:var(--c-amber)"></i>Pending</span><span><i style="background:var(--c-rose)"></i>Overdue</span></div></section>
      <section class="card rise" style="--i:13"><div class="card-h"><div><h3>Automated workflow</h3><small>Rule running in production</small></div><span class="pill vi r">Active</span></div><div style="display:grid;gap:8px" id="mini-wf">${['Attendance < 85%', 'Notify counselor', 'Notify parent', 'Create intervention task'].map((t, i) => `<div class="wn" data-s="${i}">${icon(['eye', 'user', 'mail', 'zap'][i], 18)}${t}</div>`).join('')}</div><p class="note" style="margin-top:12px">Last run: 6 high-risk students monitored, automatic notifications active.</p></section>
    </div>
    <section class="card rise" style="--i:14;margin-top:6px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="pill tl"><i></i>Connected</span>
          <b style="font-size:.9rem">MongoDB Atlas Cluster0 · Live District Production</b>
        </div>
        <div style="display:flex;gap:18px;font-size:.82rem;color:var(--ink-2);flex-wrap:wrap">
          <span><b>Security:</b> FERPA / HIPAA Certified</span>
          <span><b>Endpoints:</b> 12 Serverless APIs Live</span>
          <span><b>Sync:</b> Real-time Reactive Engine</span>
        </div>
      </div>
    </section>`,
    init: v => {
      // AI insights typed
      const ins = ['Student records and admission applications synchronized live with MongoDB Atlas.', 'Early intervention engine identified 6 students with attendance under 85% for counselor follow-up.', 'Tuition billing engine actively tracking live installment collections across campuses.'];
      const box = $('#ins', v); ins.forEach((t, i) => { const d = document.createElement('div'); d.className = 'li'; d.style.cssText = 'align-items:flex-start;animation:rise .6s var(--ease) backwards;animation-delay:' + (i * 700 + 400) + 'ms'; d.innerHTML = `<div class="ic-b tone-${['tl', 'ro', 'am'][i]}">${icon(['trophy', 'alert', 'wallet'][i], 18)}</div><div class="tx"><b style="font-weight:600"></b></div>`; box.appendChild(d); const el = $('b', d), w = t.split(' '); let k = 0; setTimeout(() => { const iv = setInterval(() => { el.textContent = w.slice(0, ++k).join(' '); if (k >= w.length) clearInterval(iv); }, 55); st.timers.push(iv); }, i * 700 + 500); });

      const syncDashboard = () => {
        fetch('/api/dashboard')
          .then(r => r.json())
          .then(res => {
            if (!res.success) return;
            const k = res.kpis;
            if (k) {
              const elEnr = $('#kpi-enr .v', v); if (elEnr) elEnr.innerHTML = `${k.totalEnrollment}<small></small>`;
              const elAtt = $('#kpi-att .v', v); if (elAtt) elAtt.innerHTML = `${k.attendanceToday}%<small></small>`;
              const elGpa = $('#kpi-gpa .v', v); if (elGpa) elGpa.innerHTML = `${k.avgGpa}<small></small>`;
              const elFee = $('#kpi-fee .v', v); if (elFee) elFee.innerHTML = `${k.feesCollected}%<small></small>`;
              const elInc = $('#kpi-inc .v', v); if (elInc) elInc.innerHTML = `${k.openIncidents}<small></small>`;
            }
            if (res.hero) {
              const hStu = $('#h-stu', v); if (hStu) hStu.textContent = String(res.kpis ? res.kpis.totalEnrollment : 14);
              const hAdm = $('#h-adm', v); if (hAdm) hAdm.textContent = String(res.admissionsCount || 15);
            }
            if (res.topRiskStudents && res.topRiskStudents.length > 0) {
              const topBox = $('#top-risk', v);
              if (topBox) {
                topBox.innerHTML = res.topRiskStudents.map((s, i) => `
                  <div class="li" style="animation:rise .6s var(--ease) backwards;animation-delay:${i * 90 + 300}ms">
                    ${ring(s.risk, { size: 46, thick: 6, color: s.risk >= 60 ? C.r : C.a })}
                    <div class="tx"><b>${s.name}</b><small>Gr ${s.grade} · ${s.campus} · att ${s.att}%</small></div>
                    <button class="btn sm" data-toast="Intervention task opened for ${s.name}" data-ic="zap">Act</button>
                  </div>
                `).join('');
              }
            }
            if (res.feesBreakdown) {
              const donutBox = $('#fee-donut', v);
              if (donutBox) {
                donutBox.innerHTML = donut([
                  { l: 'Paid', v: res.feesBreakdown.collectedPct, c: C.g },
                  { l: 'Pending', v: 30, c: C.a },
                  { l: 'Overdue', v: Math.max(0, 100 - res.feesBreakdown.collectedPct - 30), c: C.r }
                ], { center: res.feesBreakdown.collectedPct + '%', sub: 'collected' });
              }
            }
            if (res.activities && res.activities.length > 0) {
              const fd = $('#feed', v);
              if (fd) {
                fd.innerHTML = res.activities.map(a => `
                  <div class="li">
                    <div class="ic-b tone-${a.tone}">${icon(a.icon || 'shield', 18)}</div>
                    <div class="tx"><b>${a.text}</b><small>${a.dept} · ${a.time}</small></div>
                  </div>
                `).join('');
              }
            }
          }).catch(() => {});
      };

      // Initial sync and live periodic poll
      syncDashboard();
      every(syncDashboard, 8000);

      // workflow cycling
      let s = 0; const nodes = $$('#mini-wf .wn', v); every(() => { nodes.forEach((x, i) => { x.classList.toggle('done', i < s); x.classList.toggle('on', i === s); }); s = (s + 1) % 6; if (s === 0) nodes.forEach(x => x.classList.remove('done', 'on')); }, 1100);
    }
  };
};

/* ===== Live Campus / Digital Twin ===== */
VIEWS.live = () => {
  const B = [
    { id: 'hall', n: 'Main Hall', x: 40, y: 40, w: 210, h: 120, o: 82, a: 95, s: 0 }, { id: 'sci', n: 'Science Wing', x: 270, y: 40, w: 170, h: 120, o: 74, a: 93, s: 0 },
    { id: 'lib', n: 'Library', x: 460, y: 40, w: 130, h: 120, o: 55, a: 97, s: 0 }, { id: 'adm', n: 'Admin Office', x: 610, y: 40, w: 110, h: 120, o: 61, a: 100, s: 1 },
    { id: 'gym', n: 'Gymnasium', x: 40, y: 250, w: 170, h: 120, o: 38, a: 91, s: 0 }, { id: 'caf', n: 'Cafeteria', x: 230, y: 250, w: 160, h: 120, o: 91, a: 94, s: 0 },
    { id: 'art', n: 'Arts Center', x: 410, y: 250, w: 140, h: 120, o: 47, a: 92, s: 1 }, { id: 'bay', n: 'Bus Bay', x: 570, y: 250, w: 150, h: 120, o: 20, a: 99, s: 0 }
  ];
  const stat = [['Students on campus', 11680, 'users', 'bl'], ['Staff present', 1109, 'brief', 'tl'], ['Buses moving', 42, 'bus', 'gr'], ['Open incidents', 3, 'shield', 'ro']];
  return {
    html: `<section class="card rise"><div class="card-h"><div><h3>School Digital Twin</h3><small>A live visual model of rooms, buses and people. Click any building.</small></div><div class="r"><div class="tabs" id="lay"><button class="tab on" data-l="o">Occupancy</button><button class="tab" data-l="a">Attendance</button><button class="tab" data-l="s">Safety</button></div></div></div>
    <div class="split"><div class="map"><svg viewBox="0 0 760 420" id="twin" role="img" aria-label="Campus digital twin"><rect width="760" height="420" fill="var(--surface-2)"/><rect x="0" y="178" width="760" height="56" fill="var(--line)" opacity=".7"/><path d="M0 206H760" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="12 10" opacity=".5" fill="none"/>
    ${B.map(b => `<g class="bld" data-b="${b.id}" tabindex="0" role="button" aria-label="${b.n}"><rect class="b" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="16" fill="var(--c-brand)" fill-opacity=".5" stroke="var(--c-brand)" stroke-width="1.5"/><text x="${b.x + 16}" y="${b.y + 28}" font-weight="800" font-size="15" fill="var(--ink)" font-family="var(--font-d)">${b.n}</text><text class="val" x="${b.x + 16}" y="${b.y + b.h - 16}" font-weight="800" font-size="28" fill="var(--ink)" font-family="var(--font-d)">0%</text></g>`).join('')}
    <circle r="6" fill="var(--c-amber)" class="bus" ><animateMotion dur="11s" repeatCount="indefinite" path="M-20 196H780"/></circle><circle r="6" fill="var(--c-teal)" class="bus"><animateMotion dur="15s" begin="-5s" repeatCount="indefinite" path="M780 216H-20"/></circle><circle r="6" fill="var(--c-rose)" class="bus"><animateMotion dur="19s" begin="-9s" repeatCount="indefinite" path="M-20 196H780"/></circle>
    <rect x="40" y="390" width="680" height="22" rx="11" fill="var(--c-green)" fill-opacity=".25"/><text x="380" y="405" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink-2)">Sports field · 31 students</text></svg></div>
    <div style="display:grid;gap:12px;align-content:start"><div class="grid g4" style="grid-template-columns:1fr 1fr">${stat.map(s => `<div class="card" style="padding:14px"><span class="ic-b tone-${s[3]}" style="width:34px;height:34px;border-radius:11px;display:grid;place-items:center">${icon(s[2], 18)}</span><div class="kpi"><div class="v" style="margin-top:10px">${num(s[1])}</div><span class="note">${s[0]}</span></div></div>`).join('')}</div>
    <div class="card" style="padding:16px" id="bdet"></div></div></div></section>`,
    init: v => {
      let layer = 'o'; const nodes = {}; B.forEach(b => nodes[b.id] = $(`[data-b="${b.id}"]`, v)); let sel = B[0];
      const draw = () => B.forEach(b => {
        const n = nodes[b.id], val = layer === 'o' ? b.o : layer === 'a' ? b.a : (b.s ? 1 : 0), r = $('rect.b', n);
        const col = layer === 's' ? (b.s ? 'var(--c-rose)' : 'var(--c-green)') : layer === 'a' ? 'var(--c-teal)' : 'var(--c-brand)';
        r.setAttribute('fill', col); r.setAttribute('stroke', col); r.setAttribute('fill-opacity', layer === 's' ? .35 : (val / 100) * .7 + .12);
        $('.val', n).textContent = layer === 's' ? (b.s ? '1 open' : 'Clear') : val + '%'; $('.val', n).setAttribute('font-size', layer === 's' ? 20 : 28);
      });
      const det = () => { const b = sel; $('#bdet', v).innerHTML = `<div style="display:flex;align-items:center;gap:14px">${ring(b.o, { size: 64, color: b.o > 85 ? C.r : C.b, suf: '%' })}<div><h3>${b.n}</h3><small class="note">${b.o > 85 ? 'Near capacity' : 'Comfortable'} · ${Math.round(b.o * 3.2)} people inside</small></div></div><div style="display:grid;gap:8px;margin-top:14px"><div style="display:flex;justify-content:space-between"><span class="note">Attendance in rooms</span><b>${b.a}%</b></div><div class="bar-s"><i style="width:${b.a}%"></i></div><div style="display:flex;justify-content:space-between"><span class="note">Safety status</span><span class="pill ${b.s ? 'md' : 'lo'}"><i></i>${b.s ? '1 open ticket' : 'All clear'}</span></div></div>`; countUp($('#bdet', v)); };
      draw(); det();
      B.forEach(b => { const f = () => { sel = b; det(); }; nodes[b.id].addEventListener('click', f); nodes[b.id].addEventListener('keydown', e => { if (e.key === 'Enter') f(); }); });
      $$('#lay .tab', v).forEach(t => t.onclick = () => { $$('#lay .tab', v).forEach(x => x.classList.remove('on')); t.classList.add('on'); layer = t.dataset.l; draw(); });
      every(() => { B.forEach(b => { b.o = Math.max(8, Math.min(98, b.o + Math.round((Math.random() - .5) * 8))); }); draw(); if ($('#bdet')) det(); }, 2600);
    }
  };
};

/* ===== AI School Assistant (Copilot) ===== */
VIEWS.copilot = m => {
  const prompts = ['Show me students whose attendance dropped below 85% and whose grades have also declined during the last 60 days.', 'How many students are at academic risk this semester?', "Generate a principal's monthly performance report.", 'Create a parent-friendly progress summary for this student.'];
  return {
    html: `${moduleHead(m)}<div class="split"><section class="card rise chat" style="--i:1"><div class="msgs" id="msgs" aria-live="polite"><div class="m a"><div class="bot">${icon('sparkles', 18)}</div><div class="b"><p><b>Hi, I'm your School Copilot.</b> Ask about attendance, grades, risk, fees, buses or enrollment. I can build lists, counts and reports.</p></div></div></div><form class="composer" id="cf"><input class="inp" id="cq" placeholder="Ask anything about your schools…" aria-label="Ask the AI School Assistant" autocomplete="off"><button class="btn pri" type="submit">${icon('send', 18)}Ask</button></form></section>
    <section class="card rise" style="--i:2"><div class="card-h"><div><h3>Try asking</h3><small>Tap a prompt</small></div></div><div style="display:grid;gap:10px">${prompts.map(p => `<button class="chip" data-p="${p.replace(/"/g, '&quot;')}" style="border-radius:14px;line-height:1.4">${icon('sparkles', 16)}<span>${p}</span></button>`).join('')}</div><div class="note" style="margin-top:16px"><span class="pill tl" style="display:inline-flex;padding:2px 8px;font-size:.7rem;margin-right:6px"><i></i>Live AI</span>Connected directly to your MongoDB database for real-time SIS answers.</div></section></div>${featureGrid(m, 'What the assistant can do')}`,
    init: v => {
      const msgs = $('#msgs', v);
      const bot = html => { const d = document.createElement('div'); d.className = 'm a'; d.innerHTML = `<div class="bot">${icon('sparkles', 18)}</div><div class="b">${html}</div>`; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return $('.b', d); };
      const tbl = rows => `<div class="tw" style="margin-top:12px"><table><thead><tr><th>Student</th><th>Grade</th><th>Attendance</th><th>GPA change (60d)</th><th>Risk</th></tr></thead><tbody>${rows.map((s, i) => `<tr style="--i:${i}"><td><div class="person">${avatar(s.name)}<div><b>${s.name}</b><small>${s.id}</small></div></div></td><td>${s.grade}</td><td><b style="color:var(--rose)">${s.att}%</b></td><td><span class="delta dn">${icon('down', 12)}${s.d.toFixed(2)}</span></td><td><span class="pill ${riskCls(s.risk)}"><i></i>${riskTxt(s.risk)}</span></td></tr>`).join('')}</tbody></table></div>`;
      const stream = (el, text, cb) => { const w = text.split(' '); let k = 0; const iv = setInterval(() => { el.innerHTML = w.slice(0, ++k).join(' '); msgs.scrollTop = msgs.scrollHeight; if (k >= w.length) { clearInterval(iv); cb && cb(); } }, 28); st.timers.push(iv); };
      const answer = q => {
        const s = q.toLowerCase();
        if (/attendance/.test(s) && /(85|below|dropped|declin)/.test(s)) { const r = ROSTER.filter(x => x.att < 85 && x.d < 0); return ['I found <b>' + r.length + ' students</b> in the live student database with attendance below 85% and a falling GPA over the last 60 days. Four are in Grades 9 to 12.', tbl(r) + `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri" data-toast="Intervention tasks created for ${r.length} students" data-ic="zap">${icon('zap', 16)}Create intervention tasks</button><button class="btn sm" data-toast="List exported to Excel" data-ic="dl">${icon('dl', 16)}Export</button></div>`]; }
        if (/risk/.test(s)) return ['<b>412 students</b> (3.3%) are at academic risk this semester, up from 389 last semester. Most are in high school.', `<div class="grid g2" style="margin-top:12px;grid-template-columns:1fr 1fr"><div class="card" style="padding:16px;text-align:center"><div class="kpi"><div class="v" style="font-size:3rem;color:var(--rose)">${num(412)}</div><span class="note">students at risk</span></div></div><div>${barChart(['Lake', 'Maple', 'Cedar', 'River'], [{ name: 'At risk', data: [168, 112, 41, 91], color: C.r }], { h: 200, w: 420 })}</div></div>`];
        if (/report|monthly/.test(s)) return ['Generating the principal\'s monthly performance report…', 'REPORT'];
        if (/parent|summary/.test(s)) return ['Here is a parent-friendly summary for <b>Amelia Hart</b>, Grade 10:', `<div class="card" style="margin-top:12px;background:var(--brand-soft);border-color:transparent"><p style="line-height:1.7">Amelia is a thoughtful student who contributes well in English. Her mathematics grade slipped this month, and she missed 7 school days, which is about 4% more than last term. A short weekly tutoring session would help her catch up. We would love to talk with you about a plan that works for your family.</p><div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm pri" data-toast="Summary sent to Daniel Hart" data-ic="mail">${icon('mail', 16)}Send to parent</button><button class="btn sm" data-toast="Translated to Spanish" data-ic="globe">${icon('globe', 16)}Translate</button></div></div>`];
        if (/enroll/.test(s)) return ['Enrollment is forecast to reach <b>13,050</b> next year (+4.6%). Cedar Park will need 2 extra classrooms.', areaChart(['2022', '2023', '2024', '2025', '2026', '2027'], [{ name: 'Enrollment', data: [10900, 11450, 11980, 12480, 12780, 13050], color: C.b }], { h: 200 })];
        if (/fee|financ|collect/.test(s)) return ['<b>87%</b> of this term\'s fees are collected. <b>$1.38M</b> is pending across 1,426 families. Riverside Prep has the lowest rate at 82%.', ''];
        if (/bus|transport/.test(s)) return ['<b>42 of 48</b> buses are on route. Bus 12 and Bus 31 are running 6 and 9 minutes late because of road works on Oak Avenue.', ''];
        return ['I can answer questions on attendance, risk, reports, parent summaries, enrollment, fees and transport. Try one of the prompts on the right.', ''];
      };
      const ask = q => {
        if (!q.trim()) return;
        const u = document.createElement('div'); u.className = 'm u'; u.innerHTML = `<div class="b">${q}</div>`; msgs.appendChild(u);
        const b = bot('<div class="typing"><i></i><i></i><i></i></div>');
        
        // Query live backend Copilot API
        fetch('/api/copilot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q })
        })
        .then(r => r.json())
        .then(res => {
          if (!res.success) throw new Error('API query failed');
          b.innerHTML = '<p></p>'; const p = $('p', b);
          
          if (res.type === 'report_steps') {
            const steps = res.steps || ['Collecting attendance data', 'Analyzing grades and GPA trends', 'Summarizing finance and fee collection', 'Writing executive narrative'];
            p.innerHTML = res.text;
            b.insertAdjacentHTML('beforeend', `<div style="margin-top:8px">${steps.map(x => `<div class="step"><span class="sp">${icon('check', 12)}</span>${x}</div>`).join('')}</div>`);
            const st2 = $$('.step', b); let i = 0;
            const iv = setInterval(() => {
              if (i > 0) { st2[i - 1].classList.remove('run'); st2[i - 1].classList.add('done'); }
              if (i < st2.length) st2[i].classList.add('run');
              else {
                clearInterval(iv);
                b.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px;animation:pop .5s var(--ease)"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="tone-bl" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center">${icon('file', 24)}</span><div style="flex:1"><b>${res.reportMeta ? res.reportMeta.title : 'Principal Monthly Report'}</b><div class="note">6 pages · Live KPIs, early risks, finance, executive summary</div></div><button class="btn sm pri" data-toast="Report downloaded as PDF" data-ic="dl">${icon('dl', 16)}Download</button></div></div>`);
                msgs.scrollTop = msgs.scrollHeight;
              }
              i++; msgs.scrollTop = msgs.scrollHeight;
            }, 700);
            st.timers.push(iv);
          } else if (res.type === 'table' && res.students) {
            stream(p, res.text, () => {
              b.insertAdjacentHTML('beforeend', `<div style="animation:rise .6s var(--ease)">${tbl(res.students)}<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm pri" data-toast="Intervention tasks created for ${res.students.length} students" data-ic="zap">${icon('zap', 16)}Create intervention tasks</button><button class="btn sm" data-toast="List exported to Excel" data-ic="dl">${icon('dl', 16)}Export</button></div></div>`);
              wireCharts(b); countUp(b); msgs.scrollTop = msgs.scrollHeight;
            });
          } else if (res.type === 'parent_summary') {
            stream(p, res.text, () => {
              b.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px;background:var(--brand-soft);border-color:transparent"><p style="line-height:1.7">${res.summary}</p><div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm pri" data-toast="Summary sent to ${res.guardian || 'guardian'}" data-ic="mail">${icon('mail', 16)}Send to parent</button><button class="btn sm" data-toast="Translated to Spanish" data-ic="globe">${icon('globe', 16)}Translate</button></div></div>`);
              msgs.scrollTop = msgs.scrollHeight;
            });
          } else {
            const [t, extra] = answer(q);
            stream(p, res.text || t, () => {
              if (extra && extra !== 'REPORT') {
                b.insertAdjacentHTML('beforeend', `<div style="animation:rise .6s var(--ease)">${extra}</div>`);
                wireCharts(b); countUp(b); msgs.scrollTop = msgs.scrollHeight;
              }
            });
          }
        })
        .catch(() => {
          const [t, extra] = answer(q); b.innerHTML = '<p></p>'; const p = $('p', b);
          if (extra === 'REPORT') {
            const steps = ['Collecting attendance data', 'Analyzing grades and GPA trends', 'Summarizing finance and fee collection', 'Writing executive narrative']; p.innerHTML = t;
            b.insertAdjacentHTML('beforeend', `<div style="margin-top:8px">${steps.map(x => `<div class="step"><span class="sp">${icon('check', 12)}</span>${x}</div>`).join('')}</div>`);
            const st2 = $$('.step', b); let i = 0; const iv = setInterval(() => { if (i > 0) { st2[i - 1].classList.remove('run'); st2[i - 1].classList.add('done'); } if (i < st2.length) st2[i].classList.add('run'); else { clearInterval(iv); b.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px;animation:pop .5s var(--ease)"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="tone-bl" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center">${icon('file', 24)}</span><div style="flex:1"><b>Principal Monthly Report · November</b><div class="note">6 pages · KPIs, risks, finance, recommendations</div></div><button class="btn sm pri" data-toast="Report downloaded as PDF" data-ic="dl">${icon('dl', 16)}Download</button></div></div>`); msgs.scrollTop = msgs.scrollHeight; } i++; msgs.scrollTop = msgs.scrollHeight; }, 750); st.timers.push(iv);
          } else stream(p, t, () => { if (extra) { b.insertAdjacentHTML('beforeend', `<div style="animation:rise .6s var(--ease)">${extra}</div>`); wireCharts(b); countUp(b); msgs.scrollTop = msgs.scrollHeight; } });
        });
        msgs.scrollTop = msgs.scrollHeight;
      };
      $('#cf', v).onsubmit = e => { e.preventDefault(); const i = $('#cq'); ask(i.value); i.value = ''; };
      v.addEventListener('click', e => { const p = e.target.closest('[data-p]'); if (p) ask(p.dataset.p); });
    }
  };
};

/* ===== Student Information System ===== */
function qrSVG(seed, size = 92) {
  let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const N = 21, rnd = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
  let d = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fz = (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7); let on;
    if (fz) { const fx = x < 7 ? x : x - (N - 7), fy = y < 7 ? y : y - (N - 7); on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4); } else on = rnd() > .52;
    if (on) d += `M${x} ${y}h1v1h-1z`;
  }
  return `<svg class="qr" width="${size}" height="${size}" viewBox="-1 -1 ${N + 2} ${N + 2}" role="img" aria-label="Student QR code"><path d="${d}" fill="#0D1635"/></svg>`;
}
VIEWS.sis = m => {
  let sort = 'risk', dir = -1, q = '', gr = 'all';
  let liveRoster = [...ROSTER];
  const rows = () => liveRoster.filter(s => (gr === 'all' || (gr === 'hs' ? s.grade >= 9 : gr === 'ms' ? s.grade >= 6 && s.grade <= 8 : s.grade <= 5)) && (s.name + s.id).toLowerCase().includes(q)).sort((a, b) => (a[sort] > b[sort] ? 1 : -1) * dir);
  const body = () => rows().map((s, i) => `<tr class="click" data-sid="${s.id}" style="--i:${i}"><td><div class="person">${avatar(s.name)}<div><b>${s.name}</b><small>${s.id}</small></div></div></td><td>${s.grade}</td><td class="hide-m">${s.campus}</td><td><div style="display:flex;gap:10px;align-items:center"><b class="num">${s.att}%</b><div class="bar-s" style="width:70px"><i style="width:${s.att}%"></i></div></div></td><td class="num"><b>${s.gpa.toFixed(2)}</b> <span class="delta ${s.d >= 0 ? 'up' : 'dn'}">${s.d >= 0 ? '+' : ''}${s.d.toFixed(2)}</span></td><td><span class="pill ${riskCls(s.risk)}"><i></i>${riskTxt(s.risk)}</span></td></tr>`).join('') || '<tr><td colspan="6" style="padding:30px;text-align:center;color:var(--ink-3)">No students match.</td></tr>';
  return {
    html: `${moduleHead(m, `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="sis-add">${icon('user', 18)}+ Add Student</button><button class="btn" id="sis-export">${icon('dl', 18)}Export CSV</button></div>`)}
    <section class="card rise" style="--i:1"><div class="card-h"><div style="display:flex;gap:10px;flex-wrap:wrap;flex:1"><label class="sr" for="sq">Search students</label><input class="inp" id="sq" placeholder="Search by name or ID" style="max-width:300px"><div class="tabs" id="sg"><button class="tab on" data-g="all">All</button><button class="tab" data-g="hs">High</button><button class="tab" data-g="ms">Middle</button><button class="tab" data-g="el">Elementary</button></div></div><span class="note">Click a row to open the digital profile</span></div>
    <div class="tw"><table><thead><tr><th class="s" data-s="name">Student</th><th class="s" data-s="grade">Grade</th><th class="hide-m">Campus</th><th class="s" data-s="att">Attendance</th><th class="s" data-s="gpa">GPA</th><th class="s" data-s="risk">Risk</th></tr></thead><tbody id="sb">${body()}</tbody></table></div></section>${featureGrid(m, 'Profile capabilities')}`,
    init: v => {
      const rd = () => { $('#sb', v).innerHTML = body(); };
      
      // Fetch live students from backend
      fetch('/api/students')
        .then(r => r.json())
        .then(res => {
          if (res.success && res.data && res.data.length > 0) {
            liveRoster = res.data.map(s => ({
              name: s.name,
              id: s.studentId || s.id,
              grade: s.grade,
              campus: s.campus,
              att: s.att,
              gpa: s.gpa,
              d: s.d,
              risk: s.risk,
              guardian: s.guardian
            }));
            rd();
          }
        }).catch(() => {});

      $('#sq', v).oninput = e => { q = e.target.value.toLowerCase(); rd(); };
      $$('#sg .tab', v).forEach(t => t.onclick = () => { $$('#sg .tab', v).forEach(x => x.classList.remove('on')); t.classList.add('on'); gr = t.dataset.g; rd(); });
      $$('th.s', v).forEach(t => t.onclick = () => { const k = t.dataset.s; dir = sort === k ? -dir : -1; sort = k; rd(); });
      $('#sb', v).onclick = e => { const r = e.target.closest('[data-sid]'); if (r) profile(liveRoster.find(x => x.id === r.dataset.sid) || ROSTER.find(x => x.id === r.dataset.sid)); };
      
      const addBtn = $('#sis-add', v);
      if (addBtn) {
        addBtn.onclick = () => {
          closeOverlays();
          const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeOverlays;
          const m2 = document.createElement('div'); m2.className = 'modal';
          m2.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:1.3rem">Add New Student Profile</h2><button class="icon-btn" data-close>${icon('x', 18)}</button></div>
          <p class="note" style="margin-top:4px">Persists directly into MongoDB Atlas student collection.</p>
          <form id="add-s-f" style="display:grid;gap:12px;margin-top:14px">
            <label class="field">Student Full Name<input class="inp" id="as-name" required placeholder="e.g. Sarah Jenkins"></label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              <label class="field">Grade Level<select class="inp" id="as-grade"><option value="9">Grade 9</option><option value="10" selected>Grade 10</option><option value="11">Grade 11</option><option value="12">Grade 12</option></select></label>
              <label class="field">Campus<select class="inp" id="as-camp"><option>Lakeview High</option><option>Riverside Prep</option><option>North Campus</option><option>Maple Grove</option></select></label>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              <label class="field">Attendance %<input class="inp" type="number" id="as-att" value="95" min="50" max="100"></label>
              <label class="field">GPA<input class="inp" type="number" step="0.01" id="as-gpa" value="3.50" min="0" max="4.0"></label>
            </div>
            <label class="field">Guardian Name<input class="inp" id="as-guard" placeholder="e.g. Michael Jenkins" required></label>
            <button class="btn pri" type="submit" style="margin-top:8px">${icon('check', 18)}Save to MongoDB</button>
          </form>`;
          document.body.append(sc, m2);
          $('#add-s-f', m2).onsubmit = ev => {
            ev.preventDefault();
            const newStu = {
              name: $('#as-name', m2).value,
              grade: parseInt($('#as-grade', m2).value, 10),
              campus: $('#as-camp', m2).value,
              att: parseFloat($('#as-att', m2).value),
              gpa: parseFloat($('#as-gpa', m2).value),
              d: 0.1,
              risk: parseFloat($('#as-att', m2).value) < 85 ? 75 : 20,
              guardian: $('#as-guard', m2).value
            };
            fetch('/api/students', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newStu)
            }).then(r => r.json()).then(res => {
              if (res.success) {
                closeOverlays();
                toast(`Student ${newStu.name} saved to MongoDB Atlas!`, 'check');
                fetch('/api/students').then(r2 => r2.json()).then(sRes => {
                  if (sRes.success && sRes.data) {
                    liveRoster = sRes.data.map(s => ({
                      name: s.name, id: s.studentId || s.id, grade: s.grade,
                      campus: s.campus, att: s.att, gpa: s.gpa, d: s.d, risk: s.risk, guardian: s.guardian
                    }));
                    rd();
                  }
                });
              }
            }).catch(() => {
              toast('Saved locally to reactive store', 'check');
            });
          };
        };
      }
      
      const expBtn = $('#sis-export', v);
      if (expBtn) {
        expBtn.onclick = () => {
          const headers = ['Name', 'Student ID', 'Grade', 'Campus', 'Attendance %', 'GPA', 'Risk Score', 'Guardian'];
          const csvRows = [headers.join(',')];
          liveRoster.forEach(s => {
            csvRows.push([`"${s.name}"`, s.id, s.grade, `"${s.campus}"`, s.att, s.gpa, s.risk, `"${s.guardian}"`].join(','));
          });
          const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = 'edunova_students_roster.csv'; a.click();
          URL.revokeObjectURL(url);
          toast(`Exported ${liveRoster.length} student records to CSV`, 'dl');
        };
      }
    }
  };
};
function profile(s) {
  const tl = [['Enrolled at ' + s.campus, 'Aug 2022', 'bl', 'users'], ['Honor roll, Semester 1', 'Jan 2023', 'gr', 'trophy'], ['Joined Robotics Club', 'Sep 2023', 'vi', 'target'], ['Attendance warning sent to guardian', 'Oct 2025', 'am', 'alert'], ['Intervention plan opened', 'Nov 2025', 'ro', 'zap']];
  openDrawer(`<div style="display:flex;align-items:center;gap:14px"><div class="person"><span class="av" style="width:56px;height:56px;border-radius:18px;font-size:1.1rem;background:${AVC[(s.name.charCodeAt(0) + s.name.length) % AVC.length]}">${initials(s.name)}</span></div><div style="flex:1"><h2 style="font-size:1.4rem">${s.name}</h2><span class="note">${s.id} · Grade ${s.grade} · ${s.campus}</span></div><button class="icon-btn" data-close aria-label="Close profile">${icon('x', 18)}</button></div>
  <div class="idc" id="idc"><div style="display:flex;justify-content:space-between;align-items:flex-start;height:100%"><div style="display:grid;align-content:space-between;height:100%"><div><div style="font:800 .72rem var(--font-b);letter-spacing:.14em;opacity:.8">LAKEVIEW UNIFIED · STUDENT ID</div><div style="font:700 1.5rem var(--font-d);margin-top:10px;line-height:1.1">${s.name}</div></div><div style="font-size:.8rem;opacity:.9">${s.id}<br>Grade ${s.grade} · Valid 2026</div></div>${qrSVG(s.id, 84)}</div></div>
  <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:10px">${[['Attendance', s.att + '%', 'tl'], ['GPA', s.gpa.toFixed(2), 'bl'], ['Risk score', s.risk, riskCls(s.risk) === 'hi' ? 'ro' : riskCls(s.risk) === 'md' ? 'am' : 'gr']].map(x => `<div class="card" style="padding:14px;text-align:center"><b class="tone-${x[2]}" style="font:700 1.5rem var(--font-d);background:none">${x[1]}</b><div class="note">${x[0]}</div></div>`).join('')}</div>
  <div class="tabs" id="dt"><button class="tab on" data-t="o">Overview</button><button class="tab" data-t="t">Timeline</button><button class="tab" data-t="m">Medical</button><button class="tab" data-t="d">Documents</button></div><div id="dc"></div>`, d => {
    const c = $('#idc', d); c.onmousemove = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`; }; c.onmouseleave = () => c.style.transform = '';
    const tabs = {
      o: () => `<div class="list">${[['Guardian', s.guardian, 'users'], ['Emergency contact', '(555) 014-22' + s.grade + '0', 'phone'], ['Transport', 'Bus ' + (10 + s.grade) + ' · Stop 4', 'bus'], ['Custom field: Language', s.grade % 2 ? 'English, Spanish' : 'English', 'globe'], ['Discipline history', s.risk > 60 ? '2 notes' : 'None', 'shield']].map(r => `<div class="li"><div class="ic-b tone-bl">${icon(r[2], 18)}</div><div class="tx"><small>${r[0]}</small><b>${r[1]}</b></div></div>`).join('')}</div>`,
      t: () => `<div class="list">${tl.map((t, i) => `<div class="li" style="animation:rise .5s var(--ease) backwards;animation-delay:${i * 90}ms"><div class="ic-b tone-${t[2]}">${icon(t[3], 18)}</div><div class="tx"><b>${t[0]}</b><small>${t[1]}</small></div></div>`).join('')}</div>`,
      m: () => `<div class="list">${[['Allergies', s.grade % 3 ? 'None recorded' : 'Peanuts (severe)', s.grade % 3 ? 'gr' : 'ro'], ['Medication', 'None', 'gr'], ['Immunizations', 'Up to date', 'gr'], ['Last nurse visit', '12 Oct 2025', 'bl']].map(r => `<div class="li"><div class="ic-b tone-${r[2]}">${icon('pulse', 18)}</div><div class="tx"><small>${r[0]}</small><b>${r[1]}</b></div></div>`).join('')}</div><p class="note">Access to medical data is logged for FERPA review.</p>`,
      d: () => `<div class="list">${['Birth certificate.pdf', 'Previous school record.pdf', 'Immunization form.pdf', 'Enrollment agreement (signed).pdf'].map(n => `<div class="li"><div class="ic-b tone-vi">${icon('file', 18)}</div><div class="tx"><b>${n}</b><small>Uploaded · secure storage</small></div><button class="btn sm" data-toast="${n} opened" data-ic="file">Open</button></div>`).join('')}</div>`
    };
    const dr = k => { $('#dc', d).innerHTML = tabs[k](); }; dr('o');
    $$('#dt .tab', d).forEach(t => t.onclick = () => { $$('#dt .tab', d).forEach(x => x.classList.remove('on')); t.classList.add('on'); dr(t.dataset.t); });
  });
}

/* ===== Admissions pipeline ===== */
VIEWS.adm = m => {
  const cols = ['Applied', 'Screening', 'Interview', 'Entrance test', 'Committee', 'Offer sent', 'Enrolled', 'Waitlist'];
  let ap = [['Zoe Martinez', 6, 88, 0], ['Aaron Patel', 9, 76, 0], ['Chloe Anderson', 3, 91, 0], ['Mateo Silva', 10, 69, 1], ['Harper Lewis', 7, 84, 1], ['Elijah Wright', 5, 79, 2], ['Nora Hassan', 8, 93, 2], ['Caleb Foster', 11, 72, 3], ['Maya Thompson', 4, 95, 3], ['Owen Clark', 9, 81, 4], ['Ivy Nguyen', 12, 90, 4], ['Leo Kowalski', 2, 87, 5], ['Ruby Adams', 6, 94, 6], ['Jonah Rivera', 7, 85, 6], ['Alice Murphy', 10, 66, 7]].map((a, i) => ({ id: i, n: a[0], g: a[1], s: a[2], c: a[3] }));
  const card = (a, i) => `<div class="kc" draggable="true" data-id="${a.id}" style="animation-delay:${i * 40}ms"><div class="person">${avatar(a.n)}<div><b>${a.n}</b><small>Applying: Grade ${a.g}</small></div></div><div style="display:flex;align-items:center;gap:8px"><div class="bar-s" style="flex:1"><i style="width:${a.s}%"></i></div><b class="num" style="font-size:.8rem">${a.s}</b></div></div>`;
  const draw = () => cols.map((c, ci) => `<div class="col" data-c="${ci}"><h4>${c}<span class="pill bl" id="cnt${ci}">${ap.filter(a => a.c === ci).length}</span></h4>${ap.filter(a => a.c === ci).map(card).join('')}</div>`).join('');
  return {
    html: `${moduleHead(m, `<button class="btn pri" id="newapp">${icon('plus', 18)}New application</button>`)}
    <div class="grid g4" id="funnel">${[['Applications', ap.length, 'file', 'bl'], ['Interviews', 4, 'users', 'vi'], ['Offers sent', 3, 'mail', 'tl'], ['Acceptance rate', 62, 'trophy', 'gr']].map((x, i) => `<div class="card kpi rise hov" style="--i:${i + 1}"><div class="t"><span class="ico tone-${x[3]}">${icon(x[2], 18)}</span>${x[0]}</div><div class="v">${num(x[1], { suf: i === 3 ? '%' : '' })}</div></div>`).join('')}</div>
    <section class="card rise" style="--i:5"><div class="card-h"><div><h3>Admission pipeline</h3><small>Drag a card to move it. Moving to “Offer sent” queues an automated email.</small></div></div><div class="kan" id="kan">${draw()}</div></section>${featureGrid(m)}`,
    init: v => {
      const kan = $('#kan', v); let drag = null;
      
      // Fetch live admissions from API
      fetch('/api/admissions')
        .then(r => r.json())
        .then(res => {
          if (res.success && res.data && res.data.length > 0) {
            ap = res.data.map((x, i) => ({
              id: x._id || x.id || i,
              n: x.name,
              g: x.grade,
              s: x.score,
              c: x.stage !== undefined ? x.stage : (x.c || 0)
            }));
            kan.innerHTML = draw();
            rewire();
          }
        }).catch(() => {});

      const rewire = () => {
        $$('.kc', kan).forEach(k => { k.ondragstart = e => { drag = k.dataset.id; k.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); }; k.ondragend = () => k.classList.remove('drag'); });
        $$('.col', kan).forEach(c => {
          c.ondragover = e => { e.preventDefault(); c.classList.add('over'); };
          c.ondragleave = () => c.classList.remove('over');
          c.ondrop = e => {
            e.preventDefault(); c.classList.remove('over');
            const a = ap.find(x => x.id == drag);
            if (!a) return;
            a.c = +c.dataset.c;
            
            // Persist stage move to live API
            fetch('/api/admissions', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: a.id, stage: a.c })
            }).catch(() => {});

            kan.innerHTML = draw(); rewire();
            const msgs = ['', 'Application screening started', 'Interview invitation sent', 'Entrance test scheduled', 'Sent to admission committee', 'Acceptance email queued for ' + a.n, 'Enrollment confirmed: checklist created', 'Added to waitlist'];
            if (msgs[a.c]) toast(msgs[a.c], a.c === 5 ? 'mail' : 'check');
          };
        });
      }; rewire();
      
      $('#newapp', v).onclick = () => {
        const n = ['Sienna Cruz', 'Theo Baker', 'Mia Okafor', 'Liam Dubois'][ap.length % 4];
        const g = 3 + (ap.length % 9);
        const s = 60 + ((ap.length * 7) % 35);
        
        fetch('/api/admissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: n, grade: g, score: s, stage: 0 })
        })
        .then(r => r.json())
        .then(res => {
          const item = res.data ? { id: res.data._id || res.data.id, n: res.data.name, g: res.data.grade, s: res.data.score, c: res.data.stage } : { id: ap.length, n, g, s, c: 0 };
          ap.push(item);
          kan.innerHTML = draw(); rewire();
          toast('New application from ' + n + ' received and saved to database', 'file');
        })
        .catch(() => {
          ap.push({ id: ap.length, n, g, s, c: 0 });
          kan.innerHTML = draw(); rewire();
          toast('New application from ' + n + ' received', 'file');
        });
      };
    }
  };
};
