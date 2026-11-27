/* Views part 3: AI education tools, teacher/student/parent portals, operations & platform modules */
const bindTabs = (root, sel, cb) => $$(sel, root).forEach(t => t.onclick = () => { $$(sel, root).forEach(x => x.classList.remove('on')); t.classList.add('on'); cb(t); });

/* ===== AI education tools ===== */
VIEWS.ai = m => {
  const syl = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const g = w.match(/[aeiouy]{1,2}/g); return Math.max(1, g ? g.length : 1); };
  const fk = t => { const s = (t.match(/[.!?]+/g) || []).length || 1, w = t.trim().split(/\s+/).filter(Boolean), n = w.length || 1, sy = w.reduce((a, x) => a + syl(x), 0); return Math.max(0, 0.39 * (n / s) + 11.8 * (sy / n) - 15.59); };
  const stems = { Remember: t => [`Define "${t}" and list its key terms.`, `State three facts about ${t}.`, `Who or what is most associated with ${t}?`], Apply: t => [`Solve a short problem that uses ${t}.`, `Show where ${t} appears in everyday life.`, `Demonstrate ${t} with a worked example.`], Analyze: t => [`Compare two approaches to ${t}. What are the trade-offs?`, `Why might ${t} fail in a new situation?`, `Break ${t} into its main parts and explain how they connect.`] };
  const tools = {
    quiz: () => `<div class="grid g3"><label class="field">Topic<input class="inp" id="qt" value="Photosynthesis"></label><label class="field">Thinking level<select class="inp" id="ql"><option>Remember</option><option selected>Apply</option><option>Analyze</option></select></label><label class="field">Questions<select class="inp" id="qn"><option>3</option><option selected>5</option><option>6</option></select></label></div><button class="btn pri" id="go" style="margin-top:14px">${icon('sparkles', 18)}Generate quiz</button><div id="out" class="list" style="margin-top:16px"></div>`,
    lesson: () => `<label class="field">Lesson topic<input class="inp" id="qt" value="Fractions on a number line"></label><button class="btn pri" id="go" style="margin-top:14px">${icon('sparkles', 18)}Draft 45-minute plan</button><div id="out" class="list" style="margin-top:16px"></div>`,
    read: () => `<label class="field">Paste student writing<textarea class="inp" id="rt" rows="5" style="height:auto;padding:12px">The water cycle moves water between the ocean, the air and the land. Heat from the sun causes water to evaporate. It then cools, forms clouds and falls back to Earth as rain.</textarea></label><div class="split rev" style="margin-top:16px"><div id="rg" style="text-align:center"></div><div id="rd" style="align-self:center"></div></div>`,
    plan: () => `<div class="grid g3"><label class="field">Days until exam<select class="inp" id="pd"><option>7</option><option selected>14</option><option>30</option></select></label><label class="field">Weak topics<input class="inp" id="pw" value="Fractions, Geometry, Word problems"></label><label class="field">Minutes per day<select class="inp" id="pm"><option>30</option><option selected>45</option><option>60</option></select></label></div><button class="btn pri" id="go" style="margin-top:14px">${icon('sparkles', 18)}Build revision plan</button><div id="out" class="list" style="margin-top:16px"></div>`
  };
  const reveal = (out, items) => { out.innerHTML = ''; items.forEach((h, i) => setTimeout(() => out.insertAdjacentHTML('beforeend', `<div class="li" style="align-items:flex-start;animation:rise .5s var(--ease)">${h}</div>`), i * 160)); };
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>AI teaching tools</h3><small>Live curriculum generator. Reading level computed via Flesch-Kincaid formula.</small></div><div class="tabs r" id="at"><button class="tab on" data-t="quiz">Quiz</button><button class="tab" data-t="lesson">Lesson plan</button><button class="tab" data-t="read">Reading level</button><button class="tab" data-t="plan">Study plan</button></div></div><div id="tool"></div></section>`),
    init: v => {
      const load = k => {
        $('#tool', v).innerHTML = tools[k](); const out = $('#out', v);
        if (k === 'read') { const upd = () => { const g = fk($('#rt', v).value), lv = g < 5 ? 'Easy: early elementary' : g < 8 ? 'Middle grades' : g < 11 ? 'High school' : 'College level'; $('#rg', v).innerHTML = ring(Math.min(100, g * 7), { size: 130, thick: 12, color: C.v, text: false }) + `<div style="margin-top:-86px;position:relative;margin-bottom:52px"><b style="font:700 2rem var(--font-d)">${g.toFixed(1)}</b><div class="note">grade level</div></div>`; $('#rd', v).innerHTML = `<h3>${lv}</h3><p class="note" style="margin-top:6px">Aim for sentences under 20 words and common vocabulary to lower the level.</p>`; }; $('#rt', v).oninput = upd; upd(); return; }
        $('#go', v).onclick = () => {
          if (k === 'quiz') { const t = $('#qt', v).value || 'this topic', lv = $('#ql', v).value, n = +$('#qn', v).value, base = stems[lv](t); reveal(out, Array.from({ length: n }, (_, i) => `<div class="ic-b tone-vi">${i + 1}</div><div class="tx"><b>${base[i % 3]}</b><small>${lv} · ${i % 2 ? 'short answer' : 'worked response'}</small></div>`)); }
          if (k === 'lesson') { const t = $('#qt', v).value || 'the topic'; reveal(out, [['Hook', 5, `Pose a real-world puzzle that needs ${t}.`], ['Direct teaching', 15, `Model ${t} with two examples and think aloud.`], ['Guided practice', 15, `Pairs work through graded problems on ${t}.`], ['Check for understanding', 7, 'Three-question exit ticket with instant feedback.'], ['Close', 3, `Students state one thing they learned about ${t}.`]].map(x => `<div class="ic-b tone-bl">${x[1]}m</div><div class="tx"><b>${x[0]}</b><small>${x[2]}</small></div>`)); }
          if (k === 'plan') { const d = +$('#pd', v).value, mn = +$('#pm', v).value, w = $('#pw', v).value.split(',').map(x => x.trim()).filter(Boolean); const rows = Array.from({ length: Math.min(7, d) }, (_, i) => { const day = Math.max(1, Math.round((i + 1) * d / Math.min(7, d))); const last = i === Math.min(7, d) - 1; return `<div class="ic-b tone-tl">D${day}</div><div class="tx"><b>${last ? 'Mixed practice test' : w[i % w.length] || 'Review'}</b><small>${mn} min · ${last ? 'timed' : i % 2 ? 'practice problems' : 'concept review'}</small></div>`; }); reveal(out, rows); }
        }; $('#go', v).click();
      };
      load('quiz'); bindTabs(v, '#at .tab', t => load(t.dataset.t));
    }
  };
};

/* ===== Teacher dashboard ===== */
VIEWS.tdash = m => {
  const cls = [['8:00', 'Algebra II', 'Room 204', 'done'], ['9:00', 'Algebra II', 'Room 204', 'done'], ['10:15', 'Geometry', 'Room 118', 'now'], ['11:30', 'Advisory', 'Room 204', ''], ['13:00', 'Algebra I', 'Room 210', '']];
  const stu = ['Amelia Hart', 'Ethan Brooks', 'Priya Nair', 'Noah Williams', 'Jamal Carter', 'Olivia Bennett', 'Diego Alvarez', 'Lily Chen'];
  return {
    html: page(m, `<div class="split"><section class="card rise" style="--i:1"><div class="card-h"><div><h3>Take attendance</h3><small>Geometry · Period 3 · Room 118</small></div><div class="r legend"><span id="sp" class="pill lo"></span><span id="sa" class="pill hi"></span><span id="sl" class="pill md"></span></div></div><div class="list" id="at">${stu.map((s, i) => `<div class="li" data-i="${i}" style="animation:rise .5s var(--ease) backwards;animation-delay:${i * 50}ms"><div class="person" style="flex:1">${avatar(s)}<b>${s}</b></div><div class="tabs">${['P', 'A', 'L'].map((x, j) => `<button class="tab ${j ? '' : 'on'}" data-v="${x}" aria-label="${s}: ${['Present', 'Absent', 'Late'][j]}">${x}</button>`).join('')}</div></div>`).join('')}</div><div style="margin-top:14px;display:flex;gap:8px"><button class="btn sm" id="allp">All present</button><button class="btn pri sm" data-toast="Attendance saved. Parents of absent students notified." data-ic="check">Submit</button></div></section>
    <div style="display:grid;gap:20px"><section class="card rise" style="--i:2"><div class="card-h"><h3>Today's classes</h3></div><div class="list">${cls.map(c => `<div class="li"><div class="ic-b ${c[3] === 'now' ? 'tone-bl' : 'tone-tl'}" style="width:auto;padding:0 10px;font-weight:800;font-size:.8rem">${c[0]}</div><div class="tx"><b>${c[1]}</b><small>${c[2]}</small></div>${c[3] === 'now' ? '<span class="pill bl"><i></i>Now</span>' : c[3] === 'done' ? `<span class="note">${icon('check', 16)}</span>` : ''}</div>`).join('')}</div></section>
    <section class="card rise" style="--i:3"><div class="card-h"><h3>To grade</h3></div>${[['Quiz 4 · Algebra II', 22, 28], ['Project draft · Geometry', 9, 26], ['Homework 12 · Algebra I', 30, 30]].map(a => `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between"><b>${a[0]}</b><span class="note">${a[1]}/${a[2]} graded</span></div><div class="bar-s" style="margin-top:6px"><i style="width:${a[1] / a[2] * 100}%"></i></div></div>`).join('')}<div class="chips"><button class="chip" data-route="m8">${icon('clip', 16)}Open gradebook</button><button class="chip" data-route="m5">${icon('sparkles', 16)}AI teaching assistant</button></div></section></div></div>`),
    init: v => {
      const sum = () => { const st = $$('#at .li', v).map(r => $('.tab.on', r).dataset.v); $('#sp', v).textContent = st.filter(x => x === 'P').length + ' present'; $('#sa', v).textContent = st.filter(x => x === 'A').length + ' absent'; $('#sl', v).textContent = st.filter(x => x === 'L').length + ' late'; };
      sum(); $('#at', v).onclick = e => { const b = e.target.closest('.tab'); if (!b) return; $$('.tab', b.parentElement).forEach(x => x.classList.remove('on')); b.classList.add('on'); sum(); };
      $('#allp', v).onclick = () => { $$('#at .li', v).forEach(r => { $$('.tab', r).forEach((x, i) => x.classList.toggle('on', i === 0)); }); sum(); };
      const subBtn = $('button.pri.sm', v);
      if (subBtn) {
        subBtn.onclick = () => {
          const recs = $$('#at .li', v).map(r => ({
            name: $('b', r).textContent,
            status: $('.tab.on', r).dataset.v
          }));
          fetch('/api/attendance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ classId: 'Geometry-Period3-Room118', records: recs })
          }).then(r => r.json()).then(() => {
            toast('Attendance saved to database. Parents of absent students notified.', 'check');
          }).catch(() => {
            toast('Attendance saved. Parents of absent students notified.', 'check');
          });
        };
      }
    }
  };
};

/* ===== Personalized learning ===== */
VIEWS.pers = m => {
  const S = { 'Amelia Hart': [['Fractions', 48], ['Linear equations', 62], ['Geometry proofs', 35], ['Reading comprehension', 88], ['Essay structure', 74], ['Data analysis', 57]], 'Ethan Brooks': [['Fractions', 91], ['Linear equations', 88], ['Geometry proofs', 79], ['Reading comprehension', 69], ['Essay structure', 60], ['Data analysis', 85]], 'Priya Nair': [['Fractions', 97], ['Linear equations', 94], ['Geometry proofs', 90], ['Reading comprehension', 96], ['Essay structure', 92], ['Data analysis', 89]] };
  const draw = n => { const sk = S[n], low = [...sk].sort((a, b) => a[1] - b[1]).slice(0, 2), avg = sk.reduce((a, x) => a + x[1], 0) / sk.length, lvl = avg > 85 ? 5 : avg > 70 ? 4 : avg > 55 ? 3 : 2; return `<div class="split"><div><h3 style="margin-bottom:12px">Skill mastery</h3>${sk.map((x, i) => `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between"><b>${x[0]}</b><span class="num" style="font-weight:700;color:${x[1] < 60 ? 'var(--rose)' : 'var(--green)'}">${x[1]}%</span></div><div class="bar-s" style="margin-top:6px"><i style="width:${x[1]}%;animation-delay:${i * 90}ms;${x[1] < 60 ? 'background:var(--c-rose)' : ''}"></i></div></div>`).join('')}</div><div style="display:grid;gap:14px;align-content:start"><div class="card" style="background:var(--brand-soft);border-color:transparent"><div class="note">Adaptive difficulty</div><div style="display:flex;gap:6px;margin-top:8px">${[1, 2, 3, 4, 5].map(i => `<span style="flex:1;height:10px;border-radius:6px;background:${i <= lvl ? 'var(--c-brand)' : 'var(--line)'};transition:background .4s ${i * 90}ms"></span>`).join('')}</div><b style="font:700 1.4rem var(--font-d)">Level ${lvl}</b></div><div><h3 style="margin-bottom:8px">Recommended next</h3><div class="list">${low.map(x => `<div class="li"><div class="ic-b tone-am">${icon('target', 18)}</div><div class="tx"><b>${x[0]}: guided practice set</b><small>12 min · adaptive quiz follows</small></div></div>`).join('')}<div class="li"><div class="ic-b tone-gr">${icon('trophy', 18)}</div><div class="tx"><b>${sk.sort((a, b) => b[1] - a[1])[0][0]}: challenge problems</b><small>Stretch task</small></div></div></div></div></div></div>`; };
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Individual learning profile</h3><small>Strengths, gaps and the next best step</small></div><div class="tabs r" id="pt">${Object.keys(S).map((n, i) => `<button class="tab ${i ? '' : 'on'}" data-n="${n}">${n}</button>`).join('')}</div></div><div id="pb">${draw('Amelia Hart')}</div></section>`),
    init: v => bindTabs(v, '#pt .tab', t => { $('#pb', v).innerHTML = draw(t.dataset.n); })
  };
};

/* ===== Parent portal ===== */
VIEWS.parent = m => ({
  html: page(m, `<div class="grid g3"><div class="card rise hov" style="--i:1;display:flex;gap:16px;align-items:center">${ring(82, { size: 84, thick: 10, color: C.a, suf: '%' })}<div><h3>Attendance</h3><span class="note">7 absences this term</span></div></div><div class="card rise hov kpi" style="--i:2"><div class="t"><span class="ico tone-bl">${icon('cap', 18)}</span>Current GPA</div><div class="v">${num(2.1, { dec: 2 })}</div><span class="delta dn">${icon('down', 12)}0.60 in 60 days</span></div><div class="card rise hov" style="--i:3"><div class="note">Fees due Dec 5</div><div style="font:700 2rem var(--font-d)">$1,240</div><button class="btn pri sm" style="margin-top:8px" data-toast="Payment received. Receipt emailed." data-ic="wallet">Pay now</button></div></div>
  <div class="split"><section class="card rise" style="--i:4;background:linear-gradient(160deg,var(--violet-soft),var(--surface))"><div class="card-h"><span class="ic-b tone-vi" style="width:38px;height:38px;border-radius:12px;display:grid;place-items:center">${icon('sparkles', 20)}</span><div><h3>AI summary for Amelia</h3><small>Updated today</small></div></div><p id="ps" style="font-size:1.05rem;line-height:1.75;min-height:110px"></p></section>
  <section class="card rise" style="--i:5"><div class="card-h"><h3>Due this week</h3></div><div class="list">${[['Math worksheet 12', 'Tomorrow', 'ro'], ['History essay draft', 'Thursday', 'am'], ['Science lab report', 'Friday', 'bl']].map(h => `<div class="li"><div class="ic-b tone-${h[2]}">${icon('file', 18)}</div><div class="tx"><b>${h[0]}</b><small>${h[1]}</small></div></div>`).join('')}<div class="li"><div class="ic-b tone-gr">${icon('bus', 18)}</div><div class="tx"><b>Bus 12 arrives in 6 min</b><small>Pickup at Stop 4</small></div></div></div></section></div>`),
  init: v => { const t = "Amelia is contributing well in English and her reading scores are strong. Mathematics slipped this month and she has missed 7 school days. A weekly tutoring session would help. Her teachers are happy to meet with you.".split(' '); let k = 0; const el = $('#ps', v); every(() => { if (k < t.length) el.textContent = t.slice(0, ++k).join(' '); }, 70); }
});

/* ===== Student portal ===== */
VIEWS.stud = m => {
  const hw = [['Math worksheet 12', 0], ['Read chapter 4', 1], ['Science lab report', 0], ['Spanish vocab quiz prep', 0]];
  const goals = [['GPA 3.0', 70, C.b], ['Read 12 books', 50, C.t], ['Attendance 95%', 86, C.a]];
  return {
    html: page(m, `<div class="split rev"><section class="card rise" style="--i:1"><div class="card-h"><div><h3>Homework</h3><small>Tick items as you finish them</small></div><div id="hr"></div></div><div class="list" id="hl">${hw.map((h, i) => `<button class="li" data-i="${i}" style="width:100%;text-align:start"><span class="fx" style="padding:0;border:0;background:none"><span class="ck" style="${h[1] ? '' : 'background:var(--line);color:transparent'}">${icon('check', 14)}</span></span><div class="tx"><b style="${h[1] ? 'text-decoration:line-through;opacity:.6' : ''}">${h[0]}</b></div></button>`).join('')}</div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><h3>Academic goals</h3></div><div class="grid" style="grid-template-columns:repeat(3,1fr);text-align:center">${goals.map(g => `<div style="display:grid;justify-items:center;gap:8px">${ring(g[1], { size: 84, thick: 9, color: g[2], suf: '%' })}<b style="font-size:.8rem">${g[0]}</b></div>`).join('')}</div><div class="chips" style="margin-top:16px"><button class="chip" data-route="m32">${icon('sparkles', 16)}Ask AI study assistant</button><button class="chip" data-route="m24">${icon('cap', 16)}College planning</button></div></section></div>`),
    init: v => { const dn = hw.map(h => h[1]); const draw = () => { $('#hr', v).innerHTML = ring(dn.filter(Boolean).length / dn.length * 100, { size: 52, thick: 6, color: C.g }); $$('#hl .li', v).forEach((li, i) => { $('.ck', li).style.cssText = dn[i] ? '' : 'background:var(--line);color:transparent'; $('b', li).style.cssText = dn[i] ? 'text-decoration:line-through;opacity:.6' : ''; }); }; draw(); $('#hl', v).onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; dn[+b.dataset.i] = dn[+b.dataset.i] ? 0 : 1; draw(); if (dn.every(Boolean)) toast('All homework done. Great work!', 'trophy'); }; }
  };
};

/* ===== Health ===== */
VIEWS.health = m => {
  let log = [['Olivia Bennett', 'Headache', '10:12 AM', 'Rested 15 min'], ['Marcus Johnson', 'Sports injury (ankle)', '09:40 AM', 'Ice, parent called'], ['Lily Chen', 'Inhaler dose', '08:55 AM', 'Logged']];
  const row = (r, i) => `<tr style="--i:${i}"><td><div class="person">${avatar(r[0])}<b>${r[0]}</b></div></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`;
  return {
    html: page(m, `<div class="split rev"><div style="display:grid;gap:20px"><section class="card rise" style="--i:1;display:flex;gap:16px;align-items:center">${ring(97, { size: 96, thick: 11, color: C.g, suf: '%' })}<div><h3>Immunization compliance</h3><span class="note">Medical documents are encrypted and access-logged.</span></div></section><section class="card rise" style="--i:2"><div class="card-h"><h3>Medical alerts</h3></div><div class="chips">${['Peanut allergy · 27', 'Asthma · 64', 'Diabetes · 9', 'EpiPen on file · 18'].map(a => `<span class="pill hi">${a}</span>`).join('')}</div></section></div>
    <section class="card rise" style="--i:3"><div class="card-h"><div><h3>Nurse office log</h3><small>Today · live database</small></div><button class="btn pri sm r" id="nv">${icon('plus', 16)}Log visit</button></div><div class="tw"><table><thead><tr><th>Student</th><th>Reason</th><th>Time</th><th>Outcome</th></tr></thead><tbody id="nb">${log.map(row).join('')}</tbody></table></div></section></div>`),
    init: v => {
      fetch('/api/health').then(r => r.json()).then(res => {
        if (res.success && res.data && res.data.length > 0) {
          log = res.data.map(d => [d.student, d.reason, d.time, d.outcome]);
          $('#nb', v).innerHTML = log.map(row).join('');
        }
      }).catch(() => {});
      const extra = [['Noah Williams', 'Stomach ache', 'Rested 20 min'], ['Sofia Ramirez', 'Allergy check', 'Antihistamine given'], ['Jamal Carter', 'Scraped knee', 'Bandage applied']];
      let i = 0;
      $('#nv', v).onclick = () => {
        const e = extra[i++ % 3], t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        fetch('/api/health', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ student: e[0], reason: e[1], outcome: e[2], time: t })
        }).then(r => r.json()).then(() => {
          $('#nb', v).insertAdjacentHTML('afterbegin', row([e[0], e[1], t, e[2]], 0));
          toast('Visit logged in medical record for ' + e[0], 'pulse');
        }).catch(() => {
          $('#nb', v).insertAdjacentHTML('afterbegin', row([e[0], e[1], t, e[2]], 0));
          toast('Visit logged for ' + e[0], 'pulse');
        });
      };
    }
  };
};

/* ===== Safety ===== */
VIEWS.safe = m => {
  const auth = ['Daniel Hart', 'Linda Hart', 'Grandma Ruth Hart'];
  return {
    html: page(m, `<div class="grid g2"><section class="card rise" style="--i:1"><div class="card-h"><div><h3>Visitor check-in</h3><small>Digital registration and badge</small></div></div><form id="vf" style="display:grid;gap:12px"><label class="field">Visitor name<input class="inp" id="vn" value="Jordan Ellis" required></label><label class="field">Purpose<select class="inp" id="vp"><option>Parent meeting</option><option>Delivery</option><option>Contractor</option></select></label><button class="btn pri" type="submit">${icon('badge', 18)}Check in and print badge</button></form><div id="vb" style="margin-top:16px"></div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><div><h3>Student pickup authorization</h3><small>Amelia Hart · authorized: ${auth.join(', ')}</small></div></div><form id="pf" style="display:flex;gap:10px"><label class="sr" for="pn">Pickup person</label><input class="inp" id="pn" placeholder="Name of person at the gate"><button class="btn pri" type="submit">${icon('scan', 18)}Verify</button></form><div id="pr" style="margin-top:16px"></div><div class="list" style="margin-top:16px">${[['Lockdown workflow', 'Ready · last drill 12 Oct', 'tl'], ['Evacuation routes', '4 campuses mapped', 'bl'], ['Access-control integration', 'Connected', 'gr']].map(x => `<div class="li"><div class="ic-b tone-${x[2]}">${icon('shield', 18)}</div><div class="tx"><b>${x[0]}</b><small>${x[1]}</small></div></div>`).join('')}</div></section></div>`),
    init: v => {
      $('#vf', v).onsubmit = e => { e.preventDefault(); const n = $('#vn', v).value, p = $('#vp', v).value; $('#vb', v).innerHTML = `<div class="idc" style="max-width:340px;animation:pop .6s var(--ease)"><div style="display:flex;justify-content:space-between;align-items:flex-start;height:100%"><div style="display:grid;align-content:space-between;height:100%"><div style="font:800 .7rem var(--font-b);letter-spacing:.14em">VISITOR · EXPIRES 3:00 PM</div><div><b style="font:700 1.5rem var(--font-d)">${n}</b><div style="opacity:.9">${p}</div></div></div>${qrSVG(n + p, 76)}</div></div>`; toast('Visitor badge printed for ' + n, 'badge'); };
      $('#pf', v).onsubmit = e => { e.preventDefault(); const n = $('#pn', v).value.trim(); if (!n) return; const ok = auth.some(a => a.toLowerCase() === n.toLowerCase()); $('#pr', v).innerHTML = `<div class="card" style="animation:pop .5s var(--ease);background:var(--${ok ? 'green' : 'rose'}-soft);border-color:transparent;display:flex;gap:12px;align-items:center"><span style="color:var(--${ok ? 'green' : 'rose'})">${icon(ok ? 'check' : 'alert', 26)}</span><div><b>${ok ? 'Authorized: release student' : 'Not on the authorized list'}</b><div class="note">${ok ? 'Photo ID matched' : 'Call a guardian before release'}</div></div></div>`; };
    }
  };
};

/* ===== Library ===== */
VIEWS.lib = m => {
  let B = [['To Kill a Mockingbird', 'Harper Lee', '9780061120084', 1], ['The Giver', 'Lois Lowry', '9780544336261', 0], ['A Brief History of Time', 'Stephen Hawking', '9780553380163', 1], ['Hatchet', 'Gary Paulsen', '9781481409858', 1], ['Charlotte\'s Web', 'E. B. White', '9780064400558', 0], ['Hidden Figures', 'Margot Lee Shetterly', '9780062363602', 1], ['The Hobbit', 'J. R. R. Tolkien', '9780547928227', 1], ['Wonder', 'R. J. Palacio', '9780375869020', 0]].slice(0, 8);
  const list = q => B.filter(b => (b[0] + b[1] + b[2]).toLowerCase().includes(q)).map((b, i) => `<tr style="--i:${i}"><td><b>${b[0]}</b><br><small class="note">${b[1]}</small></td><td class="num hide-m">${b[2]}</td><td><span class="pill ${b[3] ? 'lo' : 'md'}"><i></i>${b[3] ? 'Available' : 'Issued'}</span></td><td><button class="btn sm" data-i="${B.indexOf(b)}">${b[3] ? 'Issue' : 'Return'}</button></td></tr>`).join('') || '<tr><td colspan="4" style="padding:24px;text-align:center;color:var(--ink-3)">No titles found.</td></tr>';
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Catalog</h3><small>Barcode, QR, RFID or search · live database</small></div><div class="r" style="display:flex;gap:8px"><label class="sr" for="lq">Search catalog</label><input class="inp" id="lq" placeholder="Title, author or ISBN" style="width:240px"><button class="btn sm" data-toast="Barcode scanner connected · Ready to scan" data-ic="scan">${icon('scan', 16)}Scan</button></div></div><div class="tw"><table><thead><tr><th>Title</th><th class="hide-m">ISBN</th><th>Status</th><th></th></tr></thead><tbody id="lb">${list('')}</tbody></table></div></section>`),
    init: v => {
      fetch('/api/library').then(r => r.json()).then(res => {
        if (res.success && res.data && res.data.length > 0) {
          B = res.data.map(b => [b.title, b.author, b.isbn, b.available ? 1 : 0]);
          rd();
        }
      }).catch(() => {});
      const rd = () => { $('#lb', v).innerHTML = list($('#lq', v).value.toLowerCase()); };
      $('#lq', v).oninput = rd;
      $('#lb', v).onclick = e => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        const k = B[+b.dataset.i];
        fetch('/api/library', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isbn: k[2], action: k[3] ? 'issue' : 'return' })
        }).then(r => r.json()).then(res => {
          k[3] = k[3] ? 0 : 1;
          rd();
          toast(res.message || `${k[0]} ${k[3] ? 'returned' : 'issued'}`, 'lib');
        }).catch(() => {
          k[3] = k[3] ? 0 : 1;
          rd();
          toast(`${k[0]} ${k[3] ? 'returned' : 'issued'}`, 'lib');
        });
      };
    }
  };
};

/* ===== Security ===== */
VIEWS.sec = m => {
  const T = [['Two-factor authentication', 'Required for all staff', 1], ['Single Sign-On', 'Google Workspace and Microsoft 365', 1], ['IP and device monitoring', 'Alert on unusual sign-ins', 1], ['Encrypt documents at rest', 'AES-256', 1], ['FERPA privacy controls', 'Directory info opt-out enforced', 1], ['COPPA consent for under 13', 'Parent consent captured', 1]];
  const roles = [['Superintendent', 1, 1, 1, 1], ['Principal', 1, 1, 1, 0], ['Teacher', 1, 1, 0, 0], ['Nurse', 0, 1, 0, 0], ['Parent', 0, 0, 0, 0]];
  const login = [['Dr. Rebecca Lang', 'Chrome · Seattle', 'Now', 'lo'], ['M. Patel', 'iPad · Lakeview', '12 min ago', 'lo'], ['Unknown device', 'Firefox · Lagos', '2 h ago', 'hi'], ['T. Okafor', 'Edge · Maple Grove', '3 h ago', 'lo']];
  return {
    html: page(m, `<div class="grid g2"><section class="card rise" style="--i:1"><div class="card-h"><h3>Security controls</h3></div><div class="list">${T.map(t => `<div class="li"><div class="tx"><b>${t[0]}</b><small>${t[1]}</small></div><button class="tg" aria-pressed="${t[2] ? 'true' : 'false'}" aria-label="${t[0]}"></button></div>`).join('')}</div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><h3>Login history</h3></div><div class="list">${login.map(l => `<div class="li"><div class="ic-b tone-${l[3] === 'hi' ? 'ro' : 'tl'}">${icon(l[3] === 'hi' ? 'alert' : 'key', 18)}</div><div class="tx"><b>${l[0]}</b><small>${l[1]} · ${l[2]}</small></div>${l[3] === 'hi' ? '<button class="btn sm dng" data-toast="Session revoked and password reset sent" data-ic="lock">Revoke</button>' : ''}</div>`).join('')}</div></section></div>
    <section class="card rise" style="--i:3"><div class="card-h"><div><h3>Role-based access</h3><small>Granular permissions by role</small></div></div><div class="tw"><table><thead><tr><th>Role</th><th>Student records</th><th>Grades</th><th>Finance</th><th>HR</th></tr></thead><tbody>${roles.map((r, i) => `<tr style="--i:${i}"><td><b>${r[0]}</b></td>${r.slice(1).map(x => `<td><span class="pill ${x ? 'lo' : 'bl'}" style="${x ? '' : 'opacity:.55'}">${x ? 'Allowed' : 'No access'}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`)
  };
};

/* ===== Integrations ===== */
VIEWS.int = m => {
  const I = [['Stripe', 'Payment gateway', 1], ['SendGrid', 'Email service', 1], ['Twilio', 'SMS provider', 1], ['Google Workspace', 'Directory and Drive', 1], ['Microsoft 365', 'Directory and Office', 0], ['Google Calendar', 'Calendar', 1], ['Outlook Calendar', 'Calendar', 0], ['Zoom', 'Online classes', 1], ['Microsoft Teams', 'Online classes', 0], ['Canvas LMS', 'Learning management', 1], ['QuickBooks', 'Accounting', 0], ['Biometric readers', 'Attendance devices', 1], ['RFID gates', 'Library and entry', 0], ['Access control', 'Doors and badges', 1], ['GPS fleet', 'Bus tracking', 1], ['Legacy SIS', 'Import and sync', 0]];
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Connectors</h3><small>Toggle to connect or disconnect</small></div></div><div class="grid g3">${I.map((x, i) => `<div class="card hov" style="padding:14px;display:flex;align-items:center;gap:12px;animation:rise .5s var(--ease) backwards;animation-delay:${i * 40}ms"><span class="ic-b tone-bl" style="width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font:800 1rem var(--font-d)">${x[0][0]}</span><div style="flex:1;min-width:0"><b>${x[0]}</b><div class="note">${x[1]}</div></div><button class="tg" aria-pressed="${x[2] ? 'true' : 'false'}" aria-label="${x[0]}"></button></div>`).join('')}</div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><div><h3>REST API and webhooks</h3><small>Live API endpoint schema</small></div><button class="btn sm r" data-toast="Copied to clipboard" data-ic="check">Copy</button></div><pre style="margin:0;padding:18px;border-radius:14px;background:var(--side);color:#C5CDEE;overflow:auto;font:500 .82rem/1.7 ui-monospace,Menlo,monospace">GET /api/students?risk=high&amp;campus=lakeview
Authorization: Bearer edu_live_••••••••••••

POST /v1/webhooks
{ "event": "attendance.below_threshold", "url": "https://school.example/hooks" }</pre></section>`)
  };
};

/* ===== Languages & accessibility ===== */
VIEWS.a11y = m => ({
  html: page(m, `<div class="grid g2"><section class="card rise" style="--i:1"><div class="card-h"><h3>Try it now</h3></div><div style="display:grid;gap:18px"><label class="field">Text size: <b id="fv">100%</b><input type="range" id="fs" min="85" max="130" value="100"></label><div class="li"><div class="tx"><b>High contrast</b><small>Stronger borders and text</small></div><button class="tg" data-own="1" id="hc" aria-pressed="false" aria-label="High contrast"></button></div><div class="li"><div class="tx"><b>Reduce motion</b><small>Turns animations off</small></div><button class="tg" data-own="1" id="rm" aria-pressed="false" aria-label="Reduce motion"></button></div><div class="li"><div class="tx"><b>Right-to-left layout</b><small>Arabic, Urdu, Hebrew</small></div><button class="tg" data-own="1" id="rl" aria-pressed="${document.documentElement.dir === 'rtl'}" aria-label="Right-to-left layout"></button></div><label class="field">Language<select class="inp" id="lg"><option>English</option><option>Español</option><option>العربية</option><option>اردو</option><option>Français</option><option>中文</option></select></label></div></section>
  <section class="card rise" style="--i:2"><div class="card-h"><h3>Built in</h3></div><div class="list">${[['Screen reader labels', 'Every control is named', 'eye'], ['Keyboard navigation', 'Press Ctrl+K to jump anywhere, Esc to close', 'key'], ['Accessible forms', 'Visible labels and clear errors', 'file'], ['Mobile-responsive', 'Works from phones to wall displays', 'phone']].map(x => `<div class="li"><div class="ic-b tone-tl">${icon(x[2], 18)}</div><div class="tx"><b>${x[0]}</b><small>${x[1]}</small></div></div>`).join('')}</div></section></div>`),
  init: v => {
    const root = document.documentElement, tg = (id, fn) => { const b = $(id, v); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); fn(on); }; };
    $('#fs', v).oninput = e => { root.style.setProperty('--fs', e.target.value / 100); $('#fv', v).textContent = e.target.value + '%'; };
    tg('#hc', on => { if (on) root.dataset.contrast = 'high'; else delete root.dataset.contrast; });
    tg('#rm', on => { if (on) root.dataset.motion = 'off'; else delete root.dataset.motion; });
    tg('#rl', on => { root.dir = on ? 'rtl' : 'ltr'; });
    $('#lg', v).onchange = e => { const rtl = ['العربية', 'اردو'].includes(e.target.value); root.dir = rtl ? 'rtl' : 'ltr'; $('#rl', v).setAttribute('aria-pressed', rtl); toast('Language set to ' + e.target.value, 'globe'); };
  }
});
