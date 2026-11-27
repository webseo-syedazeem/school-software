/* Views part 2: Timetable, Gradebook, Transport, Finance, Predictive, BI, Next-gen, Mobile */
const page = (m, inner, extra = '') => `${moduleHead(m, extra)}${inner}${featureGrid(m)}`;

/* ===== Timetable ===== */
VIEWS.tt = m => {
  const SUB = [['Math', 'Mr. Allen'], ['English', 'Ms. Brooks'], ['Science', 'Dr. Chen'], ['History', 'Mr. Diaz'], ['Art', 'Ms. Evans'], ['PE', 'Coach Ford']];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], per = ['8:00', '9:00', '10:00', '11:30', '12:30', '13:30'];
  const B = days.map((_, d) => per.map((_, p) => (d * 2 + p * 3) % 6));
  const A = days.map((_, d) => per.map((_, p) => (B[d][p] + 1 + (d + p) % 5) % 6));
  let prevented = 0;
  const cell = (d, p) => { const s = A[d][p]; return s < 0 ? `<div class="tc" data-d="${d}" data-p="${p}"></div>` : `<div class="tc fill sc${s}" data-d="${d}" data-p="${p}">${SUB[s][0]}<small>${SUB[s][1]}</small></div>`; };
  const grid = () => { let h = '<div></div>' + days.map(d => `<div class="h">${d}</div>`).join(''); per.forEach((t, p) => { if (p === 3) h += `<div class="p">Break</div>` + days.map(() => `<div class="tc brk" style="min-height:30px">Break</div>`).join(''); h += `<div class="p">P${p + 1}<br>${t}</div>` + days.map((_, d) => cell(d, p)).join(''); }); return h; };
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Class 8A · Week timetable</h3><small>Drag a subject onto a period. Double-click a period to clear. Class 8B shares the same teachers.</small></div><div class="r"><span class="pill lo" id="cf"><i></i>0 conflicts</span><button class="btn pri sm" id="auto">${icon('sparkles', 16)}AI generate</button></div></div>
    <div class="chips" style="margin-bottom:14px" id="pal">${SUB.map((s, i) => `<span class="sbj sc${i}" draggable="true" data-s="${i}">${s[0]} <small style="opacity:.7">· ${s[1]}</small></span>`).join('')}</div>
    <div class="scroll-x"><div class="tt" id="tt">${grid()}</div></div><p class="note" style="margin-top:12px">Conflict rule: a teacher cannot be placed in 8A when already teaching 8B in the same period.</p></section>`),
    init: v => {
      let ds = null; const tt = $('#tt', v);
      const redraw = () => { tt.innerHTML = grid(); wire(); };
      const flash = (d, p, msg) => { const c = $(`[data-d="${d}"][data-p="${p}"]`, tt); c.classList.add('bad'); setTimeout(() => c.classList.remove('bad'), 600); toast(msg, 'alert'); prevented++; $('#cf', v).innerHTML = `<i></i>${prevented} clash${prevented > 1 ? 'es' : ''} prevented`; };
      const wire = () => $$('.tc:not(.brk)', tt).forEach(c => {
        c.ondragover = e => { e.preventDefault(); c.classList.add('over'); }; c.ondragleave = () => c.classList.remove('over');
        c.ondrop = e => { e.preventDefault(); c.classList.remove('over'); if (ds == null) return; const d = +c.dataset.d, p = +c.dataset.p; if (B[d][p] === ds) { flash(d, p, `Conflict: ${SUB[ds][1]} already teaches 8B on ${days[d]} P${p + 1}`); return; } A[d][p] = ds; redraw(); };
        c.ondblclick = () => { A[+c.dataset.d][+c.dataset.p] = -1; redraw(); };
      });
      $$('.sbj', v).forEach(s => { s.ondragstart = e => { ds = +s.dataset.s; e.dataTransfer.setData('text/plain', ds); }; });
      wire();
      $('#auto', v).onclick = () => { let i = 0; const cells = []; days.forEach((_, d) => per.forEach((_, p) => cells.push([d, p]))); cells.forEach(([d, p]) => { A[d][p] = -1; }); redraw(); const iv = setInterval(() => { if (i >= cells.length) { clearInterval(iv); toast('Timetable generated with zero conflicts', 'sparkles'); return; } const [d, p] = cells[i++]; let s = (d * 3 + p * 2 + d) % 6; if (s === B[d][p]) s = (s + 1) % 6; A[d][p] = s; const c = $(`[data-d="${d}"][data-p="${p}"]`, tt); c.className = `tc fill sc${s}`; c.innerHTML = `${SUB[s][0]}<small>${SUB[s][1]}</small>`; }, 45); st.timers.push(iv); };
    }
  };
};

/* ===== Gradebook ===== */
VIEWS.gb = m => {
  const W = [['Homework', 20], ['Quizzes', 20], ['Midterm', 25], ['Final', 35]];
  const D = [['Amelia Hart', [78, 70, 66, 61]], ['Ethan Brooks', [92, 88, 90, 94]], ['Priya Nair', [98, 95, 96, 97]], ['Noah Williams', [60, 58, 64, 55]], ['Lily Chen', [95, 91, 89, 93]], ['Jamal Carter', [82, 76, 74, 79]], ['Olivia Bennett', [88, 84, 90, 86]], ['Diego Alvarez', [85, 80, 77, 83]]];
  const calc = s => s.reduce((a, v, i) => a + v * W[i][1] / 100, 0);
  const letter = p => p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F';
  const gp = { A: 4, B: 3, C: 2, D: 1, F: 0 };
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Grade 10 · Algebra II</h3><small>Weighted: ${W.map(w => w[0] + ' ' + w[1] + '%').join(' · ')}</small></div><div class="r"><span class="pill vi" id="gst"><i></i>Draft</span><button class="btn sm" id="lock">${icon('lock', 16)}Lock grades</button><button class="btn sm pri" id="appr">${icon('check', 16)}Approve</button></div></div>
    <div class="tw gb"><table><thead><tr><th>Student</th>${W.map(w => `<th>${w[0]}</th>`).join('')}<th>Total</th><th>Grade</th><th>GPA pts</th></tr></thead><tbody>${D.map((r, i) => `<tr style="--i:${i}" data-r="${i}"><td><div class="person">${avatar(r[0])}<b>${r[0]}</b></div></td>${r[1].map((v, j) => `<td><input type="number" min="0" max="100" value="${v}" data-j="${j}" aria-label="${r[0]} ${W[j][0]}"></td>`).join('')}<td class="num"><b class="tot"></b></td><td><span class="grade"></span></td><td class="num gpt"></td></tr>`).join('')}</tbody><tfoot><tr><td><b>Class average</b></td>${W.map((_, j) => `<td class="num av${j}"></td>`).join('')}<td class="num"><b id="cavg"></b></td><td colspan="2" class="num"><b id="cgpa"></b> avg GPA</td></tr></tfoot></table></div></section>`),
    init: v => {
      const rows = $$('tbody tr', v);
      const upd = () => { let sum = 0, gs = 0; const cs = [0, 0, 0, 0]; rows.forEach(r => { const vals = $$('input', r).map(i => Math.max(0, Math.min(100, +i.value || 0))); vals.forEach((x, j) => cs[j] += x); const t = calc(vals), L = letter(t); $('.tot', r).textContent = t.toFixed(1) + '%'; const g = $('.grade', r); g.textContent = L; g.className = 'grade ' + L; $('.gpt', r).textContent = gp[L].toFixed(1); sum += t; gs += gp[L]; }); cs.forEach((x, j) => $('.av' + j, v).textContent = (x / rows.length).toFixed(1)); $('#cavg', v).textContent = (sum / rows.length).toFixed(1) + '%'; $('#cgpa', v).textContent = (gs / rows.length).toFixed(2); };
      v.addEventListener('input', e => {
        if (e.target.matches('.gb input')) {
          upd();
          const r = e.target.closest('tr');
          if (r) {
            fetch('/api/gradebook', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'updateScore',
                studentIndex: +r.dataset.r,
                scoreIndex: +e.target.dataset.j,
                score: +e.target.value
              })
            }).catch(() => {});
          }
        }
      }); upd();
      let locked = false;
      $('#lock', v).onclick = e => {
        locked = !locked;
        $$('.gb input', v).forEach(i => i.disabled = locked);
        e.currentTarget.innerHTML = icon('lock', 16) + (locked ? 'Unlock grades' : 'Lock grades');
        $('#gst', v).className = 'pill ' + (locked ? 'tl' : 'vi');
        $('#gst', v).innerHTML = '<i></i>' + (locked ? 'Locked' : 'Draft');
        fetch('/api/gradebook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'toggleLock', locked })
        }).catch(() => {});
        toast(locked ? 'Grades locked. Editing disabled.' : 'Grades unlocked', 'lock');
      };
      $('#appr', v).onclick = () => {
        $('#gst', v).className = 'pill lo';
        $('#gst', v).innerHTML = '<i></i>Approved';
        fetch('/api/gradebook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'approve' })
        }).catch(() => {});
        toast('Sent to Head of Department for approval, report cards queued', 'check');
      };
    }
  };
};

/* ===== Transport ===== */
VIEWS.bus = m => {
  const R = [
    { n: 'Bus 12 · Northgate', c: 'var(--c-amber)', d: 'M60 360 C140 300 120 220 220 200 S350 215 380 210', sp: .0011, t: .2, late: 6 },
    { n: 'Bus 21 · Riverside', c: 'var(--c-teal)', d: 'M700 360 C620 310 640 240 540 225 S430 215 380 210', sp: .0014, t: .55, late: 0 },
    { n: 'Bus 31 · Oak Avenue', c: 'var(--c-rose)', d: 'M80 60 C170 90 200 160 290 180 S350 200 380 210', sp: .0009, t: .35, late: 9 },
    { n: 'Bus 44 · Hillcrest', c: 'var(--c-violet)', d: 'M690 70 C610 100 560 150 480 190 S410 205 380 210', sp: .0012, t: .7, late: 0 }
  ];
  return {
    html: page(m, `<div class="split"><section class="card rise" style="--i:1"><div class="card-h"><div><h3>Live bus tracking</h3><small>GPS positions, updated every second</small></div><span class="pill tl r"><i></i>Live</span></div><div class="map"><svg viewBox="0 0 760 420" id="bm" role="img" aria-label="Bus map"><rect width="760" height="420" fill="var(--surface-2)"/>${[60, 130, 200, 270, 340].map(y => `<path d="M0 ${y}H760" stroke="var(--line)" stroke-width="1"/>`).join('')}${[100, 200, 300, 400, 500, 600, 700].map(x => `<path d="M${x} 0V420" stroke="var(--line)" stroke-width="1"/>`).join('')}
    ${R.map((r, i) => `<path class="route-line" d="${r.d}" fill="none" stroke="${r.c}" stroke-width="4" stroke-linecap="round" opacity=".7" id="rp${i}"/>`).join('')}
    <g transform="translate(380 210)"><circle r="26" fill="var(--c-brand)" opacity=".18"><animate attributeName="r" values="22;34;22" dur="2.4s" repeatCount="indefinite"/></circle><rect x="-17" y="-17" width="34" height="34" rx="10" fill="var(--c-brand)"/><path d="M-9 4l9-9 9 9M-6 2v8h12V2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>
    ${R.map((r, i) => `<g class="bus" id="bb${i}"><circle r="13" fill="${r.c}"/><circle r="13" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M-6-3h12v7h-12zM-6 1h12" stroke="#fff" stroke-width="1.8" fill="none"/></g>`).join('')}</svg></div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><h3>Routes</h3></div><div class="list" id="rl">${R.map((r, i) => `<button class="li" data-r="${i}" style="width:100%;text-align:start"><span style="width:12px;height:12px;border-radius:50%;background:${r.c};flex:none"></span><div class="tx"><b>${r.n}</b><small id="eta${i}">…</small></div><span class="pill ${r.late ? 'md' : 'lo'}"><i></i>${r.late ? r.late + ' min late' : 'On time'}</span></button>`).join('')}</div><div class="grid" style="grid-template-columns:1fr 1fr;margin-top:14px"><div class="card" style="padding:14px"><div class="kpi"><div class="v">${num(42)}<small> / 48</small></div><span class="note">buses on route</span></div></div><div class="card" style="padding:14px"><div class="kpi"><div class="v">${num(1286)}</div><span class="note">riders today</span></div></div></div></section></div>`),
    init: v => {
      const paths = R.map((_, i) => $('#rp' + i, v)), lens = paths.map(p => p.getTotalLength()); let last = performance.now(); let hi = -1;
      const frame = t => { if (!$('#bm')) return; const dt = t - last; last = t;
        R.forEach((r, i) => { r.t += r.sp * dt / 16; if (r.t >= 1) r.t = 0; const p = paths[i].getPointAtLength(r.t * lens[i]); $('#bb' + i).setAttribute('transform', `translate(${p.x} ${p.y})`); const e = $('#eta' + i); if (e) e.textContent = `Arrives at school in ${Math.max(1, Math.round((1 - r.t) * 22 + r.late))} min`; });
        requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
      every(() => { const r = R[Math.floor(Math.random() * 4)]; toast(`${r.n.split(' · ')[0]} is approaching school. Parents notified.`, 'bus'); }, 9000);
      $$('#rl [data-r]', v).forEach(b => b.onclick = () => { hi = hi === +b.dataset.r ? -1 : +b.dataset.r; paths.forEach((p, i) => p.setAttribute('opacity', hi < 0 || hi === i ? .8 : .15)); });
    }
  };
};

/* ===== Finance ===== */
VIEWS.fin = m => {
  const mo = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const inv = [['Hart family', 'INV-3021', 2480, 'Paid', 'lo'], ['Johnson family', 'INV-3022', 1860, 'Pending', 'md'], ['Ramirez family', 'INV-3023', 2480, 'Overdue', 'hi'], ['Nair family', 'INV-3024', 3100, 'Paid', 'lo'], ['Williams family', 'INV-3025', 1240, 'Overdue', 'hi'], ['Chen family', 'INV-3026', 2480, 'Pending', 'md']];
  return {
    html: page(m, `<div class="split"><section class="card rise" style="--i:1"><div class="card-h"><div><h3>Revenue and expenses</h3><small>Millions USD · last 6 months</small></div><div class="r legend"><span><i style="background:var(--c-brand)"></i>Revenue</span><span><i style="background:var(--c-amber)"></i>Expenses</span></div></div>${barChart(mo, [{ name: 'Revenue', data: [3.1, 2.8, 4.6, 4.2, 3.9, 4.1], color: C.b }, { name: 'Expenses', data: [2.6, 2.7, 3.4, 3.3, 3.2, 3.4], color: C.a }], { h: 270, fmtY: v => '$' + v.toFixed(1) + 'M', label: 'Revenue and expenses' })}</section>
    <section class="card rise" style="--i:2"><div class="card-h"><div><h3>Payment plan calculator</h3><small>Tuition, aid and installments</small></div></div><div style="display:grid;gap:14px"><label class="field">Annual tuition: <b id="vt">$12,400</b><input type="range" id="rt" min="4000" max="20000" step="100" value="12400"></label><label class="field">Scholarship or aid: <b id="vd">10%</b><input type="range" id="rd" min="0" max="60" value="10"></label><label class="field">Installments<select class="inp" id="rn"><option>1</option><option>3</option><option>6</option><option selected>10</option><option>12</option></select></label><div class="card" style="background:var(--brand-soft);border-color:transparent;text-align:center"><div class="note">You pay per installment</div><div class="v" style="font:700 2.4rem var(--font-d)" id="rv"></div><div class="note" id="rs"></div></div></div></section></div>
    <div class="split rev"><section class="card rise" style="--i:3"><div class="card-h"><h3>Collection status</h3></div>${donut([{ l: 'Paid', v: 41, c: C.g }, { l: 'Pending', v: 30, c: C.a }, { l: 'Overdue', v: 29, c: C.r }], { center: '$13.6K', sub: 'invoiced' })}</section>
    <section class="card rise" style="--i:4"><div class="card-h"><h3>Recent invoices</h3><button class="btn sm pri r" id="rem">${icon('mail', 16)}Send reminders</button></div><div class="tw"><table><thead><tr><th>Family</th><th>Invoice</th><th>Amount</th><th>Status</th></tr></thead><tbody id="inv-body">${inv.map((r, i) => `<tr style="--i:${i}"><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="num">$${r[2].toLocaleString()}</td><td><span class="pill ${r[4]}"><i></i>${r[3]}</span></td></tr>`).join('')}</tbody></table></div></section></div>`),
    init: v => {
      fetch('/api/finance').then(r => r.json()).then(res => {
        if (res.success && res.data && res.data.length > 0) {
          const tbody = $('#inv-body', v);
          if (tbody) {
            tbody.innerHTML = res.data.map((r, i) => `
              <tr style="--i:${i}">
                <td><b>${r.family}</b></td>
                <td>${r.invoiceNo}</td>
                <td class="num">$${(r.amount || 0).toLocaleString()}</td>
                <td><span class="pill ${r.status === 'Paid' ? 'lo' : r.status === 'Pending' ? 'md' : 'hi'}"><i></i>${r.status}</span></td>
              </tr>
            `).join('');
          }
        }
      }).catch(() => {});

      const calc = () => { const t = +$('#rt', v).value, d = +$('#rd', v).value, n = +$('#rn', v).value, net = t * (1 - d / 100); $('#vt', v).textContent = '$' + t.toLocaleString(); $('#vd', v).textContent = d + '%'; const el = $('#rv', v); el.textContent = '$' + Math.round(net / n).toLocaleString(); $('#rs', v).textContent = `$${Math.round(net).toLocaleString()} total after $${Math.round(t - net).toLocaleString()} aid`; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = 'pop .4s var(--ease)'; };
      v.addEventListener('input', e => { if (e.target.closest('#rt,#rd,#rn')) calc(); }); calc();
      $('#rem', v).onclick = e => {
        const b = e.currentTarget;
        b.innerHTML = '<span class="ldr"></span>Sending';
        fetch('/api/finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'remind' })
        })
        .then(r => r.json())
        .then(res => {
          b.innerHTML = icon('check', 16) + 'Sent';
          toast(res.message || 'Overdue and pending families reminded', 'mail');
        })
        .catch(() => {
          b.innerHTML = icon('check', 16) + 'Sent';
          toast('2 overdue and 2 pending families reminded', 'mail');
        });
      };
    }
  };
};

/* ===== Predictive analytics ===== */
VIEWS.pred = m => {
  const pts = ROSTER.map(s => ({ x: s.att, y: s.gpa, r: s.risk, n: s.name }));
  for (let i = 0; i < 70; i++) { const a = 80 + ((i * 37) % 200) / 10, g = Math.min(4, Math.max(1.8, 1.8 + (a - 78) / 22 * 2.1 + (((i * 53) % 100) - 50) / 120)); pts.push({ x: a, y: +g.toFixed(2), r: Math.max(3, Math.round(100 - (a - 78) * 4 - g * 14)), n: 'Student ' + (100 + i) }); }
  const sx = x => 50 + (x - 78) / 22 * 600, sy = y => 270 - (y - 1.6) / 2.6 * 240;
  const dots = pts.map((p, i) => `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${p.r >= 60 ? 7 : 5}" fill="${p.r >= 60 ? 'var(--c-rose)' : p.r >= 35 ? 'var(--c-amber)' : 'var(--c-teal)'}" fill-opacity=".8" style="animation:popIn .5s var(--ease) backwards;animation-delay:${i * 12}ms;transform-box:fill-box;transform-origin:center"><title>${p.n}: ${p.x}% attendance, GPA ${p.y}, risk ${p.r}</title></circle>`).join('');
  const yrs = ['2023', '2024', '2025', '2026', '2027', '2028'], fc = [11450, 11980, 12480, 12780, 13050, 13380];
  return {
    html: page(m, `<div class="grid g4">${[['At academic risk', 412, 'alert', 'ro'], ['Attendance risk', 268, 'clip', 'am'], ['Dropout indicators', 37, 'eye', 'vi'], ['Need intervention', 96, 'zap', 'bl']].map((x, i) => `<div class="card kpi hov rise" style="--i:${i + 1}"><div class="t"><span class="ico tone-${x[3]}">${icon(x[2], 18)}</span>${x[0]}</div><div class="v">${num(x[1])}</div></div>`).join('')}</div>
    <div class="split"><section class="card rise" style="--i:5"><div class="card-h"><div><h3>Risk map</h3><small>Each dot is a student. Attendance vs GPA, colored by risk score.</small></div><div class="r legend"><span><i style="background:var(--c-rose)"></i>High</span><span><i style="background:var(--c-amber)"></i>Medium</span><span><i style="background:var(--c-teal)"></i>Low</span></div></div><div class="chart"><svg viewBox="0 0 680 310" role="img" aria-label="Scatter of attendance versus GPA">${[1.6, 2.2, 2.8, 3.4, 4].map(g => `<line class="grid" x1="50" x2="660" y1="${sy(g)}" y2="${sy(g)}"/><text class="axis" x="40" y="${sy(g) + 4}" text-anchor="end">${g.toFixed(1)}</text>`).join('')}${[80, 85, 90, 95, 100].map(a => `<text class="axis" x="${sx(a)}" y="298" text-anchor="middle">${a}%</text>`).join('')}<rect x="50" y="${sy(2.6)}" width="${sx(85) - 50}" height="${sy(1.6) - sy(2.6)}" fill="var(--c-rose)" opacity=".08" rx="10"/><text x="58" y="${sy(1.6) - 8}" class="axis" fill="var(--rose)">Intervention zone</text>${dots}</svg></div></section>
    <section class="card rise" style="--i:6"><div class="card-h"><div><h3>Enrollment forecast</h3><small>With 90% confidence band</small></div></div>${areaChart(yrs, [{ name: 'Forecast', data: fc, color: C.b, band: fc.map((v, i) => i < 3 ? [v, v] : [v * (1 - (i - 2) * .018), v * (1 + (i - 2) * .018)]) }], { h: 250, min: 11000, max: 14000, label: 'Enrollment forecast' })}</section></div>
    <section class="card rise" style="--i:7"><div class="card-h"><div><h3>Proactive alerts</h3><small>What may happen next</small></div></div><div class="grid g3">${[['Declining performance', '23 students in Grade 9 Math show a 3-week downward trend.', 'ro', 'down'], ['Teacher workload', 'Ms. Patel is scheduled for 31 periods, 6 over the limit.', 'am', 'user'], ['Transportation demand', 'Hillcrest route will exceed capacity by 14 riders in January.', 'bl', 'bus'], ['Resource requirement', 'Cedar Park needs 2 classrooms for projected Grade 1 growth.', 'vi', 'building'], ['Revenue forecast', 'Q2 tuition is projected at $9.7M, 3% above plan.', 'gr', 'up'], ['Dropout indicators', '37 seniors show combined absence and credit risk.', 'ro', 'alert']].map((a, i) => `<div class="li card hov" style="align-items:flex-start;animation:rise .6s var(--ease) backwards;animation-delay:${i * 80}ms"><div class="ic-b tone-${a[2]}">${icon(a[3], 18)}</div><div class="tx"><b>${a[0]}</b><small>${a[1]}</small></div></div>`).join('')}</div></section>`)
  };
};

/* ===== Enterprise BI ===== */
VIEWS.bi = m => {
  const mo = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const M = { Enrollment: [100, 101.4, 102.1, 103.2, 103.9, 104.8, 105.5, 106.3], Attendance: [100, 99.2, 100.1, 100.8, 99.5, 101.2, 101.6, 102], 'Avg GPA': [100, 100.4, 101, 100.7, 102, 102.6, 103.1, 103.4], 'Fee collection': [100, 96, 94, 97, 99, 101, 100.4, 102.2], Retention: [100, 100, 100.4, 100.6, 101, 101.2, 101.9, 102.4] };
  const col = [C.b, C.t, C.v, C.a, C.r]; let on = new Set(['Enrollment', 'Attendance', 'Avg GPA']);
  const draw = () => areaChart(mo, Object.keys(M).filter(k => on.has(k)).map(k => ({ name: k, data: M[k], color: col[Object.keys(M).indexOf(k)], suffix: '' })), { h: 300, fill: false, fmtY: v => v.toFixed(0), label: 'Metric index chart' });
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Custom report builder</h3><small>Pick metrics to compare. Indexed to August = 100.</small></div><div class="r"><button class="btn sm" data-toast="Exported to Excel" data-ic="dl">${icon('dl', 16)}Excel</button><button class="btn sm pri" data-toast="Exported to PDF" data-ic="dl">${icon('dl', 16)}PDF</button></div></div><div class="chips" id="mc" style="margin-bottom:14px">${Object.keys(M).map((k, i) => `<button class="chip ${on.has(k) ? 'on' : ''}" data-m="${k}"><i style="width:10px;height:10px;border-radius:4px;background:${col[i]}"></i>${k}</button>`).join('')}</div><div id="bc">${draw()}</div></section>
    <div class="grid g3">${[['Graduation rate', 94, C.g], ['Student retention', 96, C.b], ['Fee collection', 87, C.a]].map((x, i) => `<div class="card rise hov" style="--i:${i + 2};display:flex;align-items:center;gap:18px">${ring(x[1], { size: 92, thick: 10, color: x[2], suf: '%' })}<div><h3>${x[0]}</h3><span class="note">Target 95% · district wide</span></div></div>`).join('')}</div>
    <section class="card rise" style="--i:5"><div class="card-h"><div><h3>Campus comparison</h3><small>Attendance, GPA and fee collection</small></div></div><div class="tw"><table><thead><tr><th>Campus</th><th>Enrollment</th><th>Attendance</th><th>Avg GPA</th><th>Fees</th></tr></thead><tbody>${CAMPUSES.map((c, i) => `<tr style="--i:${i}"><td><b>${c.n}</b></td><td class="num">${fmtN(c.enr)}</td><td><div style="display:flex;gap:8px;align-items:center"><b class="num">${c.att}%</b><div class="bar-s" style="width:80px"><i style="width:${c.att}%"></i></div></div></td><td class="num">${c.gpa}</td><td><span class="pill ${c.fee >= 88 ? 'lo' : 'md'}">${c.fee}%</span></td></tr>`).join('')}</tbody></table></div></section>`),
    init: v => { $('#mc', v).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m; if (on.has(k)) { if (on.size > 1) on.delete(k); } else on.add(k); b.classList.toggle('on', on.has(k)); $('#bc', v).innerHTML = draw(); wireCharts($('#bc', v)); }; }
  };
};

/* ===== Next-generation features ===== */
VIEWS.wow = m => {
  const cards = [['AI Principal Copilot', 'Ask your data in natural language.', 'sparkles', 'vi', () => "data-route='m32'", 'Open'], ['School Digital Twin', 'A live model of rooms, buses and people.', 'layers', 'tl', () => "data-route='live'", 'Open'], ['Early Intervention Engine', 'Flags students who need help early.', 'zap', 'ro', () => "data-route='m26'", 'Open'], ['Live Campus Dashboard', 'Attendance, buses, events and incidents in real time.', 'pin', 'bl', () => "data-route='live'", 'Open'], ['One-Tap Emergency Mode', 'Alert selected groups or the entire community.', 'alert', 'ro', () => "id='sosb'", 'Try it'], ['School Command Center', 'Academics, finance, safety and staffing in one view.', 'grid', 'am', () => "data-route='home'", 'Open']];
  const fl = ['Reach Grade 9 Algebra', 'Practice fractions', 'Read chapter 4', 'Review fractions'];
  return {
    html: page(m, `<div class="grid g3">${cards.map((c, i) => `<div class="card wow hov rise" style="--i:${i + 1}"><div class="gl" style="background:var(--c-${['violet', 'teal', 'rose', 'brand', 'rose', 'amber'][i]})"></div><span class="ic-b tone-${c[3]}" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center">${icon(c[2], 22)}</span><h3>${c[0]}</h3><p>${c[1]}</p><div><button class="btn sm" ${c[4]()}>${c[5]}${icon('up', 14)}</button></div></div>`).join('')}</div>
    <div class="split rev"><section class="card rise" style="--i:7"><div class="card-h"><div><h3>Student Success Score</h3><small>Weights are set by your school</small></div></div><div class="gauge-wrap" id="gg"></div><div style="display:grid;gap:10px;margin-top:10px" id="sl">${[['Academics', 45], ['Attendance', 25], ['Behavior', 15], ['Engagement', 15]].map((x, i) => `<label class="field"><span style="display:flex;justify-content:space-between">${x[0]}<b class="sv">${x[1]}</b></span><input type="range" min="0" max="100" value="${x[1]}" data-i="${i}"></label>`).join('')}</div><p class="note">Student: Amelia Hart (academics 61, attendance 82, behavior 90, engagement 70)</p></section>
    <div style="display:grid;gap:20px"><section class="card rise" style="--i:8"><div class="card-h"><div><h3>AI Parent Insights</h3><small>What parents receive each week</small></div></div><div class="card" style="background:var(--brand-soft);border-color:transparent"><p style="font-size:1.05rem;line-height:1.6">“Your child's mathematics performance <b style="color:var(--green)">improved this month</b>, while attendance has <b style="color:var(--amber)">slightly declined</b>.”</p></div></section>
    <section class="card rise" style="--i:9"><div class="card-h"><div><h3>AI Student Coach</h3><small>Organizes homework and study plans</small></div></div><div class="msgs" id="cm" style="min-height:0;max-height:180px"><div class="m a"><div class="bot">${icon('sparkles', 18)}</div><div class="b">Hi Amelia. What should we work on today?</div></div></div><div class="chips">${['Plan my week', 'Explain fractions', 'Quiz me on history'].map(p => `<button class="chip" data-c="${p}">${p}</button>`).join('')}</div></section></div></div>
    <section class="card rise" style="--i:10"><div class="card-h"><div><h3>Automated Workflow Engine</h3><small>If attendance < 85% → notify counselor → notify parent → create intervention task</small></div><button class="btn pri sm r" id="runwf">${icon('play', 16)}Run simulation</button></div><div class="wf" id="wf">${[['Attendance < 85%', 'eye'], ['Notify counselor', 'user'], ['Notify parent', 'mail'], ['Create intervention task', 'zap']].map((x, i) => (i ? '<div class="wl"><i></i></div>' : '') + `<div class="wn">${icon(x[1], 18)}${x[0]}</div>`).join('')}</div><div class="note" id="wlog" style="margin-top:14px"></div></section>`),
    init: v => {
      $('#sosb', v).onclick = openSOS;
      const g = () => { const w = $$('#sl input', v).map(i => +i.value), sc = [61, 82, 90, 70], t = w.reduce((a, b) => a + b, 0) || 1, s = sc.reduce((a, x, i) => a + x * w[i], 0) / t; $$('#sl .sv', v).forEach((e, i) => e.textContent = w[i]); $('#gg', v).innerHTML = ring(Math.round(s), { size: 190, thick: 16, color: s >= 75 ? C.g : s >= 60 ? C.a : C.r, suf: '' }).replace('animation', 'animation'); };
      g(); $('#sl', v).addEventListener('input', g);
      const cm = $('#cm', v), rep = { 'Plan my week': 'Mon: fractions (30 min). Tue: history chapter 4. Wed: quiz review. Thu: essay outline. Fri: rest and recap.', 'Explain fractions': 'A fraction is a part of a whole. If a pizza has 8 slices and you eat 3, you ate 3/8.', 'Quiz me on history': 'Question 1: Which document began the American Revolution’s formal break from Britain?' };
      v.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; cm.insertAdjacentHTML('beforeend', `<div class="m u"><div class="b">${b.dataset.c}</div></div>`); setTimeout(() => { cm.insertAdjacentHTML('beforeend', `<div class="m a"><div class="bot">${icon('sparkles', 18)}</div><div class="b">${rep[b.dataset.c]}</div></div>`); cm.scrollTop = cm.scrollHeight; }, 600); });
      $('#runwf', v).onclick = () => { const n = $$('.wn', v), l = $$('.wl', v), log = $('#wlog', v), msg = ['Detected: Amelia Hart at 82.4%', 'Counselor Ms. Reyes notified', 'Parent Daniel Hart notified by SMS and email', 'Intervention task #1042 created and assigned']; n.forEach(x => x.classList.remove('on', 'done')); l.forEach(x => x.classList.remove('on')); log.textContent = ''; let i = 0; const iv = setInterval(() => { if (i > 0) { n[i - 1].classList.replace('on', 'done'); } if (i >= n.length) { clearInterval(iv); toast('Workflow completed', 'check'); return; } if (i > 0) l[i - 1].classList.add('on'); n[i].classList.add('on'); log.innerHTML = '✓ ' + msg.slice(0, i + 1).join('<br>✓ '); i++; }, 900); st.timers.push(iv); };
    }
  };
};

/* ===== Mobile app ===== */
VIEWS.mob = m => {
  const tabs = { home: ['home', 'Home'], bus: ['bus', 'Bus'], grades: ['bars', 'Grades'], pay: ['wallet', 'Pay'] };
  const scr = {
    home: () => `<div><small class="note">Good afternoon</small><h3 style="font-size:1.3rem">Daniel Hart</h3></div><div class="idc" style="padding:14px"><div style="display:flex;justify-content:space-between"><div style="display:grid;align-content:space-between"><div style="font:800 .6rem var(--font-b);letter-spacing:.12em">DIGITAL ID</div><div><b style="font:700 1.05rem var(--font-d)">Amelia Hart</b><div style="font-size:.7rem;opacity:.9">S-24018 · Grade 10</div></div></div>${qrSVG('S-24018', 62)}</div></div><div class="mini-c" style="display:flex;gap:12px;align-items:center">${ring(82, { size: 50, thick: 6, color: C.a, suf: '%' })}<div><b>Attendance</b><div class="note">Slightly down this month</div></div></div><div class="mini-c"><b>AI summary</b><p class="note" style="margin-top:4px">Math improved, attendance needs a little attention this week.</p></div>`,
    bus: () => `<h3>Bus 12</h3><div class="mini-c"><svg viewBox="0 0 240 140" style="width:100%"><rect width="240" height="140" rx="12" fill="var(--surface-2)"/><path id="mp" d="M20 120 C60 100 70 60 120 60 S190 40 215 30" fill="none" stroke="var(--c-amber)" stroke-width="4" stroke-dasharray="6 6" class="route-line"/><circle r="9" fill="var(--c-amber)" stroke="#fff" stroke-width="2"><animateMotion dur="8s" repeatCount="indefinite" path="M20 120 C60 100 70 60 120 60 S190 40 215 30"/></circle><circle cx="215" cy="30" r="8" fill="var(--c-brand)"/></svg><div style="display:flex;justify-content:space-between;margin-top:8px"><b>Arrives in 6 min</b><span class="pill md"><i></i>Delayed</span></div></div><button class="btn pri" data-toast="Pickup alert enabled" data-ic="bell">${icon('bell', 16)}Alert me at 2 min</button>`,
    grades: () => `<h3>Grades</h3>${[['Mathematics', 'C', 66], ['English', 'B', 84], ['Science', 'B', 81], ['History', 'A', 92]].map(g => `<div class="mini-c"><div style="display:flex;justify-content:space-between"><b>${g[0]}</b><span class="grade ${g[1]}" style="width:30px;height:30px;font-size:.85rem">${g[1]}</span></div><div class="bar-s" style="margin-top:8px"><i style="width:${g[2]}%"></i></div></div>`).join('')}`,
    pay: () => `<h3>Fees</h3><div class="mini-c" style="text-align:center"><div class="note">Due Dec 5</div><div style="font:700 2rem var(--font-d)">$1,240</div></div><button class="btn pri" data-toast="Payment of $1,240 received. Receipt emailed." data-ic="wallet">${icon('wallet', 16)}Pay with Apple Pay</button><button class="btn" data-toast="Permission slip signed" data-ic="check">${icon('file', 16)}Sign permission slip</button>`
  };
  return {
    html: page(m, `<div class="split rev"><section class="card rise" style="--i:1;background:linear-gradient(160deg,var(--brand-soft),var(--surface))"><div class="phone"><div class="screen"><div class="sbody" id="sb">${scr.home()}</div><nav class="sbar">${Object.entries(tabs).map(([k, t], i) => `<button class="${i ? '' : 'on'}" data-t="${k}">${icon(t[0], 20)}${t[1]}</button>`).join('')}</nav></div></div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><h3>One unified mobile experience</h3></div><div class="list">${[['iOS and Android', 'Native apps from one codebase', 'phone', 'bl'], ['Push notifications', 'Attendance, grades, buses and emergencies', 'bell', 'am'], ['QR check-in', 'Digital ID scans at the gate', 'scan', 'tl'], ['Digital signatures', 'Forms and permission slips', 'file', 'vi']].map(x => `<div class="li"><div class="ic-b tone-${x[3]}">${icon(x[2], 18)}</div><div class="tx"><b>${x[0]}</b><small>${x[1]}</small></div></div>`).join('')}</div><p class="note" style="margin-top:14px">Tap the tabs on the phone to explore.</p></section></div>`),
    init: v => { $('.sbar', v).onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; $$('.sbar button', v).forEach(x => x.classList.remove('on')); b.classList.add('on'); const s = $('#sb', v); s.innerHTML = scr[b.dataset.t](); s.scrollTop = 0; }; }
  };
};
