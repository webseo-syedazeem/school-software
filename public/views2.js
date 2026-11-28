/* Views part 2: Timetable, Gradebook, Finance, Predictive, BI, Next-gen, Mobile — all backed by stored records */
const page = (m, inner, extra = '') => `${moduleHead(m, extra)}${inner}${featureGrid(m)}`;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/* ===== Timetable with clash prevention ===== */
VIEWS.tt = m => {
  const periods = () => ((st.settings.timetable || {}).periods || ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00']);
  const days = () => DAYS.slice(0, Number((st.settings.timetable || {}).days) || 5);
  let all = [], cls = store.get('tt-class') || '';
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Weekly timetable</h3><small>Click an empty period to schedule a lesson; click a lesson to edit it. A teacher or room cannot be booked twice in the same period.</small></div><div class="r" style="flex-wrap:wrap"><select class="sel" id="tt-cls" aria-label="Class"></select><button class="btn sm" id="tt-new">${icon('plus', 16)}New class</button><button class="btn sm" id="tt-per">${icon('clock', 16)}Periods</button><button class="btn sm" id="tt-exp">${icon('dl', 16)}Export</button></div></div>
    <div id="tt-body">${loading()}</div><p class="note" style="margin-top:12px" id="tt-note"></p></section>`),
    init: v => {
      const sel = $('#tt-cls', v);
      const classes = () => [...new Set(all.map(x => x.className))].sort();
      const clash = (x, ignoreId) => all.find(y => y.id !== ignoreId && y.day === x.day && y.period === x.period && ((x.teacher && y.teacher && y.teacher === x.teacher) || (x.room && y.room && y.room === x.room) || y.className === x.className));
      const render = () => {
        const cs = classes(); if (cls && !cs.includes(cls)) cs.push(cls);
        if (!cls && cs.length) cls = cs[0];
        sel.innerHTML = cs.length ? cs.map(c => `<option ${c === cls ? 'selected' : ''}>${esc(c)}</option>`).join('') : '<option value="">No classes yet</option>';
        if (!cls) { $('#tt-body', v).innerHTML = empty('cal', 'No timetable yet', 'Create a class (for example "Grade 8-A") and start placing lessons.', `<button class="btn sm pri" data-newcls>${icon('plus', 16)}New class</button>`); $('#tt-note', v).textContent = ''; return; }
        const P = periods(), D = days(), mine = all.filter(x => x.className === cls);
        let h = `<div class="tt" style="grid-template-columns:70px repeat(${D.length},minmax(110px,1fr))"><div></div>${D.map(d => `<div class="h">${d}</div>`).join('')}`;
        P.forEach((t, p) => { h += `<div class="p">P${p + 1}<br>${esc(t)}</div>` + D.map((_, d) => { const x = mine.find(y => y.day === d && y.period === p); return x ? `<button class="tc fill sc${Math.abs([...String(x.subject)].reduce((a, c) => a + c.charCodeAt(0), 0)) % 6}" data-slot="${x.id}">${esc(x.subject)}<small>${esc(x.teacher || '')}${x.room ? ' · ' + esc(x.room) : ''}</small></button>` : `<button class="tc" data-d="${d}" data-p="${p}" aria-label="Add lesson ${D[d]} period ${p + 1}">${icon('plus', 14)}</button>`; }).join(''); });
        $('#tt-body', v).innerHTML = `<div class="scroll-x">${h}</div></div>`;
        const teachers = new Set(mine.map(x => x.teacher).filter(Boolean));
        $('#tt-note', v).textContent = `${mine.length} lesson(s) scheduled for ${cls} · ${teachers.size} teacher(s) · ${all.length} lesson(s) across ${classes().length} class(es).`;
      };
      const load = async () => { try { all = (await API.list('timetable')).map(x => ({ ...x, day: Number(x.day), period: Number(x.period) })); render(); } catch (e) { $('#tt-body', v).innerHTML = empty('alert', 'Could not load timetable', esc(e.message)); } };
      const slotForm = (x, d, p) => formModal({
        title: x ? 'Edit lesson' : `Schedule lesson · ${days()[d]} P${p + 1}`, sub: cls,
        fields: [{ k: 'subject', l: 'Subject', req: true }, { k: 'teacher', l: 'Teacher', o: 'teachers' }, { k: 'room', l: 'Room' }, { k: 'day', l: 'Day', t: 'select', o: days(), req: true, def: days()[d] }, { k: 'period', l: 'Period', t: 'select', o: periods().map((t, i) => `P${i + 1} · ${t}`), req: true, def: `P${p + 1} · ${periods()[p]}` }],
        values: x ? { ...x, day: days()[x.day], period: `P${x.period + 1} · ${periods()[x.period]}` } : {},
        submit: x ? 'Save lesson' : 'Add lesson',
        onSubmit: async f => {
          const doc = { className: cls, subject: f.subject, teacher: f.teacher, room: f.room, day: days().indexOf(f.day), period: Number(String(f.period).split(' ')[0].slice(1)) - 1 };
          const c = clash(doc, x && x.id);
          if (c) throw new Error(c.className === cls ? `${cls} already has ${c.subject} in that period` : `Clash: ${c.teacher === doc.teacher ? 'teacher ' + c.teacher : 'room ' + c.room} is already booked for ${c.className} (${c.subject}) in that period`);
          if (x) await API.update('timetable', x.id, doc); else await API.create('timetable', doc);
          toast('Timetable saved', 'cal'); load();
        }
      });
      v.addEventListener('click', async e => {
        const empt = e.target.closest('.tc[data-d]'); if (empt) return slotForm(null, +empt.dataset.d, +empt.dataset.p);
        const slot = e.target.closest('[data-slot]');
        if (slot) {
          const x = all.find(y => y.id === slot.dataset.slot);
          openModal(`${modalHead(esc(x.subject), `${esc(cls)} · ${days()[x.day]} P${x.period + 1} (${esc(periods()[x.period] || '')})`)}<div class="list" style="margin-top:10px"><div class="li"><div class="tx"><small>Teacher</small><b>${esc(x.teacher || '—')}</b></div></div><div class="li"><div class="tx"><small>Room</small><b>${esc(x.room || '—')}</b></div></div></div><div class="mft"><button class="btn dng" data-del>${icon('trash', 16)}Remove</button><span class="spacer"></span><button class="btn pri" data-ed>${icon('edit', 16)}Edit</button></div>`, md => {
            $('[data-ed]', md).onclick = () => slotForm(x);
            $('[data-del]', md).onclick = async () => { try { await API.remove('timetable', x.id); closeOverlays(); toast('Lesson removed'); load(); } catch (err) { fail(err); } };
          });
        }
        if (e.target.closest('[data-newcls]')) $('#tt-new', v).click();
      });
      sel.onchange = e => { cls = e.target.value; store.set('tt-class', cls); render(); };
      $('#tt-new', v).onclick = () => formModal({ title: 'New class timetable', fields: [{ k: 'name', l: 'Class name', req: true, ph: 'e.g. Grade 8-A' }], submit: 'Create', onSubmit: async f => { cls = f.name; store.set('tt-class', cls); render(); } });
      $('#tt-per', v).onclick = () => formModal({ title: 'School day', sub: 'Applies to every class', fields: [{ k: 'periods', l: 'Period start times (comma separated)', req: true, full: true, def: periods().join(', ') }, { k: 'days', l: 'School days per week', t: 'select', o: ['5', '6'], def: String(days().length) }], onSubmit: async f => { const ps = f.periods.split(',').map(x => x.trim()).filter(Boolean); if (!ps.length) throw new Error('Enter at least one period'); await API.saveSettings({ timetable: { periods: ps, days: Number(f.days) } }); render(); toast('School day saved'); } });
      $('#tt-exp', v).onclick = () => { if (!all.length) return toast('Nothing to export', 'alert'); download(`timetable-${localISO()}.csv`, toCSV(['Class', 'Day', 'Period', 'Start', 'Subject', 'Teacher', 'Room'], all.map(x => [x.className, days()[x.day], x.period + 1, periods()[x.period], x.subject, x.teacher, x.room])), 'text/csv'); };
      load();
    }
  };
};

/* ===== Gradebook ===== */
const letterOf = p => p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F';
const GP = { A: 4, B: 3, C: 2, D: 1, F: 0 };
VIEWS.gb = m => {
  let books = [], cur = null, saveT = null;
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div class="tools"><label class="sr" for="gb-sel">Gradebook</label><select class="sel" id="gb-sel"></select><span class="pill vi" id="gst" hidden><i></i></span></div><div class="r" style="flex-wrap:wrap"><button class="btn sm pri" id="gb-new">${icon('plus', 16)}New gradebook</button></div></div><div id="gb-body">${loading()}</div></section>`),
    init: v => {
      const total = row => { let s = 0, w = 0; cur.weights.forEach((x, i) => { const sc = row.scores[i]; if (sc === '' || sc == null || isNaN(Number(sc))) return; s += Number(sc) * x.w; w += x.w; }); return w ? s / w : null; };
      const persist = (log) => { clearTimeout(saveT); saveT = setTimeout(async () => { try { await API.update('gradebooks', cur.id, { rows: cur.rows, ...(log ? { _log: log } : {}) }); $('#gb-saved', v) && ($('#gb-saved', v).textContent = 'Saved ' + new Date().toLocaleTimeString()); } catch (e) { fail(e); } }, log ? 0 : 700); };
      const upd = () => {
        let sum = 0, gs = 0, n = 0; const cs = cur.weights.map(() => [0, 0]);
        $$('tbody tr[data-r]', v).forEach(r => { const row = cur.rows[+r.dataset.r], t = total(row); row.scores.forEach((x, j) => { if (x !== '' && x != null) { cs[j][0] += Number(x); cs[j][1]++; } }); const L = t == null ? null : letterOf(t); $('.tot', r).textContent = t == null ? '—' : t.toFixed(1) + '%'; const g = $('.grade', r); g.textContent = L || '–'; g.className = 'grade ' + (L || ''); $('.gpt', r).textContent = L ? GP[L].toFixed(1) : '—'; if (t != null) { sum += t; gs += GP[L]; n++; } });
        cs.forEach((x, j) => { const el = $('.av' + j, v); if (el) el.textContent = x[1] ? (x[0] / x[1]).toFixed(1) : '—'; });
        if ($('#cavg', v)) { $('#cavg', v).textContent = n ? (sum / n).toFixed(1) + '%' : '—'; $('#cgpa', v).textContent = n ? (gs / n).toFixed(2) : '—'; }
      };
      const render = () => {
        $('#gb-sel', v).innerHTML = books.length ? books.map(b => `<option value="${b.id}" ${cur && b.id === cur.id ? 'selected' : ''}>${esc(b.title)}</option>`).join('') : '<option>No gradebooks</option>';
        const gst = $('#gst', v);
        if (!cur) { gst.hidden = true; $('#gb-body', v).innerHTML = empty('clip', 'No gradebooks yet', 'Create a gradebook for a class and subject, set the weights, then add students from the SIS.', `<button class="btn sm pri" data-gbnew>${icon('plus', 16)}New gradebook</button>`); return; }
        const locked = cur.status === 'Locked' || cur.status === 'Approved';
        gst.hidden = false; gst.className = 'pill ' + (cur.status === 'Approved' ? 'lo' : cur.status === 'Locked' ? 'tl' : 'vi'); gst.innerHTML = '<i></i>' + esc(cur.status || 'Draft');
        $('#gb-body', v).innerHTML = `<div class="card-h" style="margin-top:-4px"><div><b>${esc(cur.subject || cur.title)}</b> <span class="note">${cur.grade ? 'Grade ' + esc(cur.grade) : ''}${cur.campus ? ' · ' + esc(cur.campus) : ''}${cur.teacher ? ' · ' + esc(cur.teacher) : ''} · Weights: ${cur.weights.map(w => esc(w.name) + ' ' + w.w + '%').join(' · ')}</span></div><div class="r" style="flex-wrap:wrap"><span class="note" id="gb-saved"></span><button class="btn sm" id="gb-add" ${locked ? 'disabled' : ''}>${icon('users', 16)}Add students</button><button class="btn sm" id="gb-edit" ${locked ? 'disabled' : ''}>${icon('edit', 16)}Settings</button><button class="btn sm" id="gb-lock">${icon('lock', 16)}${cur.status === 'Locked' ? 'Unlock' : 'Lock'}</button><button class="btn sm pri" id="gb-appr" ${cur.status === 'Approved' ? 'disabled' : ''}>${icon('check', 16)}Approve</button><button class="btn sm" id="gb-exp">${icon('dl', 16)}Report cards CSV</button><button class="icon-btn" id="gb-del" aria-label="Delete gradebook">${icon('trash', 16)}</button></div></div>
        ${cur.rows.length ? `<div class="tw gb"><table><thead><tr><th>Student</th>${cur.weights.map(w => `<th>${esc(w.name)}</th>`).join('')}<th>Total</th><th>Grade</th><th>GPA pts</th><th></th></tr></thead><tbody>${cur.rows.map((r, i) => `<tr style="--i:${Math.min(i, 20)}" data-r="${i}"><td><div class="person">${avatar(r.name)}<b>${esc(r.name)}</b></div></td>${cur.weights.map((w, j) => `<td><input type="number" min="0" max="100" value="${r.scores[j] == null ? '' : esc(r.scores[j])}" data-j="${j}" aria-label="${esc(r.name)} ${esc(w.name)}" ${locked ? 'disabled' : ''}></td>`).join('')}<td class="num"><b class="tot"></b></td><td><span class="grade"></span></td><td class="num gpt"></td><td>${locked ? '' : `<button class="icon-btn" data-rm="${i}" aria-label="Remove ${esc(r.name)}">${icon('x', 14)}</button>`}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>Class average</b></td>${cur.weights.map((_, j) => `<td class="num av${j}"></td>`).join('')}<td class="num"><b id="cavg"></b></td><td colspan="3" class="num"><b id="cgpa"></b> avg GPA</td></tr></tfoot></table></div>` : empty('users', 'No students in this gradebook', 'Add students from the Student Information System.', `<button class="btn sm pri" data-gbadd>${icon('users', 16)}Add students</button>`)}`;
        if (cur.rows.length) upd();
      };
      const load = async (keepId) => {
        try { books = (await API.list('gradebooks', { campus: st.campus })).map(b => ({ ...b, weights: b.weights && b.weights.length ? b.weights : [{ name: 'Score', w: 100 }], rows: (b.rows || []).map(r => ({ ...r, scores: r.scores || [] })) })); }
        catch (e) { $('#gb-body', v).innerHTML = empty('alert', 'Could not load gradebooks', esc(e.message)); return; }
        const want = keepId || store.get('gb-cur'); cur = books.find(b => b.id === want) || books[0] || null; render();
      };
      const parseW = s => { const w = s.split(',').map(x => x.trim()).filter(Boolean).map(x => { const mm = x.match(/^(.*?)[\s:]+(\d+(?:\.\d+)?)\s*%?$/); return mm ? { name: mm[1].trim(), w: Number(mm[2]) } : null; }); if (!w.length || w.some(x => !x || !x.name || !(x.w > 0))) throw new Error('Weights must look like "Homework 20, Quizzes 20, Midterm 25, Final 35"'); const t = w.reduce((a, x) => a + x.w, 0); if (Math.abs(t - 100) > 0.01) throw new Error(`Weights must add up to 100 (currently ${t})`); return w; };
      const bookFields = [{ k: 'title', l: 'Gradebook title', req: true, ph: 'e.g. Grade 10-A Mathematics · Term 1' }, { k: 'subject', l: 'Subject', req: true }, { k: 'grade', l: 'Grade', t: 'select', o: GRADES }, { k: 'campus', l: 'Campus', o: 'campuses' }, { k: 'teacher', l: 'Teacher', o: 'teachers' }, { k: 'term', l: 'Term / semester' }, { k: 'weights', l: 'Assessment weights (must total 100)', req: true, full: true, def: 'Homework 20, Quizzes 20, Midterm 25, Final 35' }];
      const newBook = () => formModal({ title: 'New gradebook', fields: bookFields, submit: 'Create gradebook', onSubmit: async f => { const b = await API.create('gradebooks', { ...f, weights: parseW(f.weights), rows: [], status: 'Draft' }); store.set('gb-cur', b.id); toast('Gradebook created'); load(b.id); } });
      const addStudents = async () => {
        const studs = (await API.students()).filter(s => (s.status || 'Active') === 'Active' && !cur.rows.some(r => r.studentId === s.id));
        const match = studs.filter(s => !cur.grade || String(s.grade) === String(cur.grade));
        const pool = match.length ? match : studs;
        if (!pool.length) return toast('All active students are already in this gradebook (or none exist)', 'alert');
        openModal(`${modalHead('Add students', `${pool.length} available${match.length && cur.grade ? ' in grade ' + esc(cur.grade) : ''}`)}<div style="display:flex;gap:8px;margin-top:10px"><button class="btn sm" data-all>Select all</button></div><div class="list" style="max-height:50vh;overflow:auto;margin-top:8px">${pool.map(s => `<label class="li" style="cursor:pointer"><input type="checkbox" value="${s.id}"> ${avatar(s.name)}<div class="tx"><b>${esc(s.name)}</b><small>Grade ${esc(s.grade)}${s.section ? '-' + esc(s.section) : ''} · ${esc(s.campus || '')}</small></div></label>`).join('')}</div><div class="mft"><button class="btn" data-close>Cancel</button><button class="btn pri" data-ok>${icon('check', 16)}Add selected</button></div>`, md => {
          $('[data-all]', md).onclick = () => $$('input[type=checkbox]', md).forEach(c => c.checked = true);
          $('[data-ok]', md).onclick = async () => { const ids = $$('input:checked', md).map(c => c.value); if (!ids.length) return; ids.forEach(id => { const s = pool.find(x => x.id === id); cur.rows.push({ studentId: s.id, name: s.name, scores: cur.weights.map(() => '') }); }); closeOverlays(); try { await API.update('gradebooks', cur.id, { rows: cur.rows, _log: `${ids.length} student(s) added to gradebook ${cur.title}` }); render(); toast(`${ids.length} student(s) added`); } catch (e) { fail(e); } };
        }, 'wide');
      };
      $('#gb-sel', v).onchange = e => { cur = books.find(b => b.id === e.target.value); store.set('gb-cur', cur ? cur.id : ''); render(); };
      $('#gb-new', v).onclick = newBook;
      v.addEventListener('input', e => { if (e.target.matches('.gb input')) { const r = +e.target.closest('tr').dataset.r, j = +e.target.dataset.j; let val = e.target.value === '' ? '' : Math.max(0, Math.min(100, Number(e.target.value))); cur.rows[r].scores[j] = val; upd(); persist(); } });
      v.addEventListener('click', async e => {
        const id = e.target.closest('button') && e.target.closest('button').id;
        if (e.target.closest('[data-gbnew]')) return newBook();
        if (e.target.closest('[data-gbadd]') || id === 'gb-add') return addStudents();
        const rm = e.target.closest('[data-rm]'); if (rm) { const r = cur.rows[+rm.dataset.rm]; if (await confirmBox(`Remove <b>${esc(r.name)}</b> and their scores from this gradebook?`, 'Remove')) { cur.rows.splice(+rm.dataset.rm, 1); render(); persist(`${r.name} removed from gradebook ${cur.title}`); } return; }
        if (id === 'gb-lock') { const s = cur.status === 'Locked' ? 'Draft' : 'Locked'; try { await API.update('gradebooks', cur.id, { status: s, _log: `Gradebook ${s === 'Locked' ? 'locked' : 'unlocked'}: ${cur.title}` }); cur.status = s; render(); toast(s === 'Locked' ? 'Grades locked; editing disabled' : 'Grades unlocked', 'lock'); } catch (err) { fail(err); } }
        if (id === 'gb-appr') { if (!(await confirmBox('Approve this gradebook? Approved grades are locked and count toward report cards.', 'Approve', false))) return; try { await API.update('gradebooks', cur.id, { status: 'Approved', approvedAt: new Date().toISOString(), _log: `Gradebook approved: ${cur.title}` }); cur.status = 'Approved'; render(); toast('Gradebook approved', 'check'); } catch (err) { fail(err); } }
        if (id === 'gb-edit') formModal({ title: 'Gradebook settings', fields: bookFields, values: { ...cur, weights: cur.weights.map(w => `${w.name} ${w.w}`).join(', ') }, onSubmit: async f => { const w = parseW(f.weights); const rows = cur.rows.map(r => ({ ...r, scores: w.map((_, i) => r.scores[i] == null ? '' : r.scores[i]) })); await API.update('gradebooks', cur.id, { ...f, weights: w, rows, _log: `Gradebook settings updated: ${f.title}` }); load(cur.id); toast('Saved'); } });
        if (id === 'gb-del') { if (await confirmBox(`Delete gradebook <b>${esc(cur.title)}</b> and all of its scores?`)) { try { await API.remove('gradebooks', cur.id); store.set('gb-cur', ''); load(); toast('Gradebook deleted'); } catch (err) { fail(err); } } }
        if (id === 'gb-exp') { if (!cur.rows.length) return toast('No students to export', 'alert'); download(`report-cards-${(cur.title || 'gradebook').replace(/\W+/g, '-')}.csv`, toCSV(['Student', ...cur.weights.map(w => `${w.name} (${w.w}%)`), 'Total %', 'Letter', 'GPA points'], cur.rows.map(r => { const t = total(r), L = t == null ? '' : letterOf(t); return [r.name, ...cur.weights.map((_, i) => r.scores[i]), t == null ? '' : t.toFixed(1), L, L ? GP[L] : '']; })), 'text/csv'); }
      });
      load();
    }
  };
};

/* ===== Transport (record-based; no simulated GPS) ===== */
VIEWS.bus = m => crudView(m, MODCFG[11]);

/* ===== Finance ===== */
const INV_FIELDS = [
  { k: 'family', l: 'Family / payer', req: true }, { k: 'student', l: 'Student', o: 'students' }, { k: 'campus', l: 'Campus', o: 'campuses' },
  { k: 'description', l: 'Description', ph: 'e.g. Tuition · Term 1' }, { k: 'amount', l: 'Amount', t: 'number', req: true, min: 0 },
  { k: 'dueDate', l: 'Due date', t: 'date', def: () => localISO(new Date(Date.now() + 14 * 864e5)) }, { k: 'status', l: 'Status', o: ['Pending', 'Paid', 'Cancelled'], def: 'Pending', req: true },
  { k: 'invoiceNo', l: 'Invoice number', ph: 'Auto-generated if blank' }, { k: 'notes', l: 'Notes', t: 'textarea' }
];
const EXP_FIELDS = [{ k: 'title', l: 'Expense', req: true }, { k: 'category', l: 'Category', o: ['Salaries', 'Utilities', 'Maintenance', 'Supplies', 'Transport', 'Technology', 'Food services', 'Other'] }, { k: 'amount', l: 'Amount', t: 'number', req: true, min: 0 }, { k: 'date', l: 'Date', t: 'date', def: () => localISO(), req: true }, { k: 'campus', l: 'Campus', o: 'campuses' }, { k: 'vendor', l: 'Vendor', o: 'vendors' }, { k: 'notes', l: 'Notes', t: 'textarea' }];
const invStatus = i => (i.status === 'Paid' || i.status === 'Cancelled') ? i.status : (i.dueDate && i.dueDate < localISO() ? 'Overdue' : (i.status || 'Pending'));
const stCls = s => s === 'Paid' ? 'lo' : s === 'Overdue' ? 'hi' : s === 'Cancelled' ? 'bl' : 'md';
VIEWS.fin = m => {
  let inv = [], exp = [], tab = 'inv', q = '';
  return {
    html: page(m, `<div class="grid g4" id="fin-k">${loading()}</div>
    <div class="split"><section class="card rise" style="--i:1"><div class="card-h"><div><h3>Income and expenses</h3><small>Last 6 months · paid invoices vs recorded expenses</small></div><div class="r legend"><span><i style="background:var(--c-brand)"></i>Collected</span><span><i style="background:var(--c-amber)"></i>Expenses</span></div></div><div id="fin-ch">${loading()}</div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><div><h3>Payment plan calculator</h3><small>Tuition, aid and installments</small></div></div><div style="display:grid;gap:14px"><label class="field">Annual tuition<input class="inp" type="number" id="rt" min="0" step="100"></label><label class="field">Scholarship or aid: <b id="vd">0%</b><input type="range" id="rd" min="0" max="100" value="0"></label><label class="field">Installments<select class="inp" id="rn"><option>1</option><option>2</option><option>3</option><option>4</option><option>6</option><option selected>10</option><option>12</option></select></label><div class="card" style="background:var(--brand-soft);border-color:transparent;text-align:center"><div class="note">Per installment</div><div class="v" style="font:700 2.2rem var(--font-d)" id="rv">—</div><div class="note" id="rs"></div></div></div></section></div>
    <section class="card rise" style="--i:3"><div class="card-h"><div class="tools"><div class="tabs" id="fin-t"><button class="tab on" data-t="inv">Invoices</button><button class="tab" data-t="exp">Expenses</button></div><input class="inp" id="fin-q" placeholder="Search" aria-label="Search"><select class="sel" id="fin-s" aria-label="Status"><option value="">All statuses</option><option>Pending</option><option>Overdue</option><option>Paid</option><option>Cancelled</option></select></div><div class="r" style="flex-wrap:wrap"><button class="btn sm" id="rem">${icon('mail', 16)}Log reminders</button><button class="btn sm" id="fin-exp">${icon('dl', 16)}Export</button><button class="btn sm pri" id="fin-add">${icon('plus', 16)}Add</button></div></div><div class="tw" id="fin-tb">${loading()}</div></section>`),
    init: v => {
      const render = () => {
        const live = inv.filter(i => i.status !== 'Cancelled'), by = s => live.filter(i => invStatus(i) === s).reduce((a, i) => a + (Number(i.amount) || 0), 0);
        const paid = by('Paid'), pend = by('Pending'), over = by('Overdue'), tot = paid + pend + over, expT = exp.reduce((a, x) => a + (Number(x.amount) || 0), 0);
        $('#fin-k', v).innerHTML = [['Invoiced', tot ? money(tot) : null, 'file', 'bl', `${live.length} invoice(s)`], ['Collected', tot ? money(paid) : null, 'wallet', 'gr', tot ? Math.round(paid / tot * 100) + '% collection rate' : ''], ['Outstanding', tot ? money(pend + over) : null, 'clock', 'am', `${money(over)} overdue`], ['Expenses', exp.length ? money(expT) : null, 'coin', 'ro', `${exp.length} record(s)`]].map((x, i) => kpiCard(x[0], x[1] == null ? '<span class="muted">—</span>' : x[1], x[2], x[3], x[4], i + 1)).join('');
        const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); return localISO(d).slice(0, 7); });
        const inc = months.map(mo => live.filter(i => invStatus(i) === 'Paid' && String(i.paidAt || i.dueDate || i.createdAt || '').slice(0, 7) === mo).reduce((a, i) => a + Number(i.amount || 0), 0));
        const ex = months.map(mo => exp.filter(x => String(x.date || x.createdAt || '').slice(0, 7) === mo).reduce((a, x) => a + Number(x.amount || 0), 0));
        $('#fin-ch', v).innerHTML = inc.some(Boolean) || ex.some(Boolean) ? barChart(months.map(mo => new Date(mo + '-01T00:00:00').toLocaleDateString(undefined, { month: 'short' })), [{ name: 'Collected', data: inc, color: C.b }, { name: 'Expenses', data: ex, color: C.a }], { h: 270, fmtY: x => money(x), padL: 70, label: 'Income and expenses' }) : empty('bars', 'No financial history yet', 'Record payments and expenses to see the monthly comparison.');
        wireCharts(v);
        const s = $('#fin-s', v).value, ql = q.toLowerCase();
        if (tab === 'inv') {
          const rows = inv.filter(i => (!s || invStatus(i) === s) && (!ql || JSON.stringify(i).toLowerCase().includes(ql)));
          $('#fin-tb', v).innerHTML = rows.length ? `<table><thead><tr><th>Invoice</th><th>Family / student</th><th>Amount</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>${rows.map((r, i) => { const S = invStatus(r); return `<tr style="--i:${Math.min(i, 20)}"><td><b>${esc(r.invoiceNo)}</b><br><small class="note">${esc(r.description || '')}</small></td><td><b>${esc(r.family)}</b><br><small class="note">${esc(r.student || '')}${r.campus ? ' · ' + esc(r.campus) : ''}</small></td><td class="num"><b>${money(r.amount)}</b></td><td>${fmtDate(r.dueDate)}</td><td><span class="pill ${stCls(S)}"><i></i>${S}</span></td><td><div class="acts">${S !== 'Paid' && S !== 'Cancelled' ? `<button class="btn sm" data-pay="${r.id}">${icon('check', 14)}Mark paid</button>` : ''}<button class="icon-btn" data-ei="${r.id}" aria-label="Edit">${icon('edit', 14)}</button><button class="icon-btn" data-di="${r.id}" aria-label="Delete">${icon('trash', 14)}</button></div></td></tr>`; }).join('')}</tbody></table>` : empty('wallet', inv.length ? 'No invoices match' : 'No invoices yet', inv.length ? 'Change the search or status filter.' : 'Create the first invoice for a family.', inv.length ? '' : `<button class="btn sm pri" data-addfirst>${icon('plus', 16)}New invoice</button>`);
        } else {
          const rows = exp.filter(x => !ql || JSON.stringify(x).toLowerCase().includes(ql));
          $('#fin-tb', v).innerHTML = rows.length ? `<table><thead><tr><th>Expense</th><th>Category</th><th>Amount</th><th>Date</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr style="--i:${Math.min(i, 20)}"><td><b>${esc(r.title)}</b><br><small class="note">${esc(r.vendor || '')}${r.campus ? ' · ' + esc(r.campus) : ''}</small></td><td>${esc(r.category || '—')}</td><td class="num"><b>${money(r.amount)}</b></td><td>${fmtDate(r.date)}</td><td><div class="acts"><button class="icon-btn" data-ee="${r.id}" aria-label="Edit">${icon('edit', 14)}</button><button class="icon-btn" data-de="${r.id}" aria-label="Delete">${icon('trash', 14)}</button></div></td></tr>`).join('')}</tbody></table>` : empty('coin', exp.length ? 'No expenses match' : 'No expenses yet', 'Record spending to track your budget.', exp.length ? '' : `<button class="btn sm pri" data-addfirst>${icon('plus', 16)}New expense</button>`);
        }
        $('#fin-s', v).style.display = tab === 'inv' ? '' : 'none'; $('#rem', v).style.display = tab === 'inv' ? '' : 'none';
        const rt = $('#rt', v); if (!rt.value) { const a = live.filter(i => Number(i.amount) > 0); rt.value = a.length ? Math.round(a.reduce((x, i) => x + Number(i.amount), 0) / a.length) : ''; calc(); }
      };
      const calc = () => { const t = Number($('#rt', v).value) || 0, d = +$('#rd', v).value, n = +$('#rn', v).value, net = t * (1 - d / 100); $('#vd', v).textContent = d + '%'; $('#rv', v).textContent = t ? money(net / n) : '—'; $('#rs', v).textContent = t ? `${money(net)} total after ${money(t - net)} aid · ${n} installment(s)` : 'Enter the annual tuition'; };
      const load = async () => { try { [inv, exp] = await Promise.all([API.list('invoices', { campus: st.campus }), API.list('expenses', { campus: st.campus })]); render(); } catch (e) { $('#fin-tb', v).innerHTML = empty('alert', 'Could not load finance data', esc(e.message)); } };
      const add = (rec) => tab === 'inv'
        ? formModal({ title: rec ? 'Edit invoice' : 'New invoice', fields: INV_FIELDS, values: rec || {}, onSubmit: async x => { if (x.status === 'Paid' && (!rec || rec.status !== 'Paid')) x.paidAt = new Date().toISOString(); rec ? await API.update('invoices', rec.id, x) : await API.create('invoices', x); toast('Invoice saved', 'wallet'); load(); } })
        : formModal({ title: rec ? 'Edit expense' : 'New expense', fields: EXP_FIELDS, values: rec || {}, onSubmit: async x => { rec ? await API.update('expenses', rec.id, x) : await API.create('expenses', x); toast('Expense saved'); load(); } });
      v.addEventListener('input', e => { if (e.target.closest('#rt,#rd,#rn')) calc(); if (e.target.id === 'fin-q') { q = e.target.value; render(); } });
      $('#fin-s', v).onchange = render;
      bindTabs(v, '#fin-t .tab', t => { tab = t.dataset.t; render(); });
      $('#fin-add', v).onclick = () => add();
      v.addEventListener('click', async e => {
        if (e.target.closest('[data-addfirst]')) return add();
        const p = e.target.closest('[data-pay]'); if (p) { try { const r = inv.find(x => x.id === p.dataset.pay); await API.update('invoices', r.id, { status: 'Paid', paidAt: new Date().toISOString(), _log: `Payment received: ${r.invoiceNo} · ${r.family} · ${money(r.amount)}` }); toast('Payment recorded', 'wallet'); load(); } catch (err) { fail(err); } }
        const ei = e.target.closest('[data-ei]'); if (ei) add(inv.find(x => x.id === ei.dataset.ei));
        const ee = e.target.closest('[data-ee]'); if (ee) add(exp.find(x => x.id === ee.dataset.ee));
        const di = e.target.closest('[data-di],[data-de]'); if (di) { const isI = !!di.dataset.di, r = isI ? inv.find(x => x.id === di.dataset.di) : exp.find(x => x.id === di.dataset.de); if (await confirmBox(`Delete ${isI ? 'invoice <b>' + esc(r.invoiceNo) + '</b>' : 'expense <b>' + esc(r.title) + '</b>'}?`)) { try { await API.remove(isI ? 'invoices' : 'expenses', r.id); toast('Deleted'); load(); } catch (err) { fail(err); } } }
      });
      $('#rem', v).onclick = async e => {
        const due = inv.filter(i => ['Pending', 'Overdue'].includes(invStatus(i)));
        if (!due.length) return toast('No pending or overdue invoices', 'check');
        if (!(await confirmBox(`Log payment reminders for <b>${due.length}</b> unpaid invoice(s)? Each reminder is recorded in Smart Communication${((st.settings.connectors || {}).SendGrid === 'Live' || (st.settings.connectors || {}).Twilio === 'Live') ? '' : '. No email/SMS provider is marked Live, so nothing is sent externally'}.`, 'Log reminders', false))) return;
        const b = e.currentTarget; b.disabled = true;
        try { for (const i of due) await API.create('messages', { title: `Payment reminder ${i.invoiceNo}`, audience: i.family, channel: 'Email', body: `Invoice ${i.invoiceNo} for ${money(i.amount)} is ${invStatus(i).toLowerCase()} (due ${i.dueDate || 'n/a'}).`, status: 'Logged', campus: i.campus || '' }); toast(`${due.length} reminder(s) logged`, 'mail'); }
        catch (err) { fail(err); }
        b.disabled = false;
      };
      $('#fin-exp', v).onclick = () => { if (tab === 'inv') { if (!inv.length) return toast('Nothing to export', 'alert'); download(`invoices-${localISO()}.csv`, toCSV(['Invoice', 'Family', 'Student', 'Campus', 'Description', 'Amount', 'Due', 'Status', 'Paid at'], inv.map(i => [i.invoiceNo, i.family, i.student, i.campus, i.description, i.amount, i.dueDate, invStatus(i), i.paidAt])), 'text/csv'); } else { if (!exp.length) return toast('Nothing to export', 'alert'); download(`expenses-${localISO()}.csv`, toCSV(['Expense', 'Category', 'Amount', 'Date', 'Campus', 'Vendor'], exp.map(x => [x.title, x.category, x.amount, x.date, x.campus, x.vendor])), 'text/csv'); } };
      calc(); load();
    }
  };
};

/* ===== Predictive analytics ===== */
VIEWS.pred = m => ({
  html: page(m, `<div class="grid g4" id="pr-k">${loading()}</div>
  <div class="split"><section class="card rise" style="--i:5"><div class="card-h"><div><h3>Risk map</h3><small>Each dot is a student with both attendance and GPA data</small></div><div class="r legend"><span><i style="background:var(--c-rose)"></i>High</span><span><i style="background:var(--c-amber)"></i>Medium</span><span><i style="background:var(--c-teal)"></i>Low</span></div></div><div id="pr-sc">${loading()}</div></section>
  <section class="card rise" style="--i:6"><div class="card-h"><div><h3>Enrollment projection</h3><small>Current students plus the admissions pipeline</small></div></div><div id="pr-en">${loading()}</div></section></div>
  <section class="card rise" style="--i:7"><div class="card-h"><div><h3>Proactive alerts</h3><small>Rules evaluated against your records right now</small></div></div><div class="grid g3" id="pr-al">${loading()}</div></section>
  <section class="card rise" style="--i:8"><div class="card-h"><div><h3>Students needing intervention</h3><small>Risk ≥ 35, highest first</small></div><button class="btn sm r" id="pr-run">${icon('zap', 16)}Create tasks for high risk</button></div><div class="tw" id="pr-tb">${loading()}</div></section>`),
  init: async v => {
    const load = async () => {
      let s, adm, tt, buses, camps, inv, ints;
      try { [s, adm, tt, buses, camps, inv, ints] = await Promise.all([API.students(), API.list('admissions'), API.list('timetable'), API.list('buses'), API.list('campuses'), API.list('invoices'), API.list('interventions')]); }
      catch (e) { $('#pr-k', v).innerHTML = empty('alert', 'Could not load', esc(e.message)); return; }
      s = s.filter(x => (x.status || 'Active') === 'Active');
      const acad = s.filter(x => x.gpa != null && x.gpa < 2.0), attR = s.filter(x => x.att != null && x.att < 90), drop = s.filter(x => x.att != null && x.att < 80 && x.gpa != null && x.gpa < 2.0);
      const need = s.filter(x => x.risk != null && x.risk >= 60 && !ints.some(i => i.studentId === x.id && i.status !== 'Closed'));
      $('#pr-k', v).innerHTML = [['Academic risk (GPA < 2.0)', acad.length, 'alert', 'ro'], ['Attendance risk (< 90%)', attR.length, 'clip', 'am'], ['Dropout indicators', drop.length, 'eye', 'vi'], ['High risk, no open task', need.length, 'zap', 'bl']].map((x, i) => kpiCard(x[0], num(x[1]), x[2], x[3], '', i + 1)).join('');
      const pts = s.filter(x => x.att != null && x.gpa != null);
      if (pts.length) {
        const minA = Math.min(70, ...pts.map(p => p.att)), sx = a => 50 + (a - minA) / (100 - minA) * 600, sy = g => 270 - g / 4 * 240;
        $('#pr-sc', v).innerHTML = `<div class="chart"><svg viewBox="0 0 680 310" role="img" aria-label="Attendance versus GPA">${[0, 1, 2, 3, 4].map(g => `<line class="grid" x1="50" x2="660" y1="${sy(g)}" y2="${sy(g)}"/><text class="axis" x="40" y="${sy(g) + 4}" text-anchor="end">${g.toFixed(1)}</text>`).join('')}${[minA, (minA + 100) / 2, 100].map(a => `<text class="axis" x="${sx(a)}" y="298" text-anchor="middle">${Math.round(a)}%</text>`).join('')}<rect x="50" y="${sy(2)}" width="${Math.max(0, sx(85) - 50)}" height="${sy(0) - sy(2)}" fill="var(--c-rose)" opacity=".08" rx="10"/><text x="58" y="${sy(0) - 8}" class="axis" fill="var(--rose)">Intervention zone</text>${pts.map((p, i) => `<circle cx="${sx(p.att).toFixed(1)}" cy="${sy(p.gpa).toFixed(1)}" r="${p.risk >= 60 ? 7 : 5}" fill="${p.risk >= 60 ? 'var(--c-rose)' : p.risk >= 35 ? 'var(--c-amber)' : 'var(--c-teal)'}" fill-opacity=".8" style="animation:popIn .5s var(--ease) backwards;animation-delay:${Math.min(i, 80) * 12}ms;transform-box:fill-box;transform-origin:center"><title>${esc(p.name)}: ${p.att}% attendance, GPA ${p.gpa}, risk ${p.risk}</title></circle>`).join('')}</svg></div>`;
      } else $('#pr-sc', v).innerHTML = empty('eye', 'No students with both attendance and grades', 'The risk map plots students once registers and grades are recorded.');
      const offers = adm.filter(a => a.stage === 5).length, pipeline = adm.filter(a => a.stage >= 0 && a.stage <= 4).length, enrolledPipe = adm.filter(a => a.stage === 6 && !a.studentId).length;
      $('#pr-en', v).innerHTML = s.length || adm.length ? `${barChart(['Current', '+ Enrolled (not yet in SIS)', '+ Offers', '+ In review'], [{ name: 'Students', data: [s.length, s.length + enrolledPipe, s.length + enrolledPipe + offers, s.length + enrolledPipe + offers + pipeline], color: C.b }], { h: 240, label: 'Enrollment projection' })}<p class="note">Upper bound assumes every offer and applicant in review enrolls.</p>` : empty('users', 'No enrollment data yet', 'Add students and applications to project enrollment.');
      const al = [];
      const lowAtt = s.filter(x => x.att != null && x.att < 85); if (lowAtt.length) al.push(['Declining attendance', `${lowAtt.length} student(s) are below 85% attendance.`, 'ro', 'down']);
      const load2 = {}; tt.forEach(x => { if (x.teacher) load2[x.teacher] = (load2[x.teacher] || 0) + 1; }); const maxP = Number((st.settings.timetable || {}).maxPeriods) || 25; Object.entries(load2).filter(([, n]) => n > maxP).forEach(([t, n]) => al.push(['Teacher workload', `${t} is scheduled for ${n} periods per week (limit ${maxP}).`, 'am', 'user']));
      buses.filter(b => Number(b.capacity) && Number(b.riders) > Number(b.capacity)).forEach(b => al.push(['Transport capacity', `Bus ${b.busNo} has ${b.riders} riders for ${b.capacity} seats.`, 'bl', 'bus']));
      camps.filter(c => Number(c.capacity)).forEach(c => { const n = s.filter(x => x.campus === c.name).length; if (n / c.capacity >= .9) al.push(['Campus capacity', `${c.name} is at ${Math.round(n / c.capacity * 100)}% of capacity (${n}/${c.capacity}).`, 'vi', 'building']); });
      const over = inv.filter(i => invStatus(i) === 'Overdue'); if (over.length) al.push(['Revenue at risk', `${over.length} overdue invoice(s) totalling ${money(over.reduce((a, i) => a + Number(i.amount || 0), 0))}.`, 'am', 'wallet']);
      if (drop.length) al.push(['Dropout indicators', `${drop.length} student(s) combine attendance under 80% with GPA under 2.0.`, 'ro', 'alert']);
      $('#pr-al', v).innerHTML = al.length ? al.map((a, i) => `<div class="li card hov" style="align-items:flex-start;animation:rise .6s var(--ease) backwards;animation-delay:${i * 80}ms"><div class="ic-b tone-${a[2]}">${icon(a[3], 18)}</div><div class="tx"><b>${esc(a[0])}</b><small>${esc(a[1])}</small></div></div>`).join('') : `<div style="grid-column:1/-1">${empty('check', 'No alerts', 'No rule is triggered by your current records.')}</div>`;
      const risky = s.filter(x => x.risk != null && x.risk >= 35).sort((a, b) => b.risk - a.risk);
      $('#pr-tb', v).innerHTML = risky.length ? studentTable(risky).replace('<div class="tw" style="margin-top:12px">', '<div>') : empty('shield', 'No students at risk', 'Risk is computed from attendance and grades.');
      countUp($('#pr-k', v)); wireCharts(v);
      $('#pr-run', v).onclick = async () => { if (!need.length) return toast('Every high-risk student already has an open task', 'check'); try { for (const x of need) await API.create('interventions', { student: x.name, studentId: x.id, campus: x.campus || '', reason: x.riskReasons.join('; ') || `Risk score ${x.risk}`, owner: 'Counselor', status: 'Open', source: 'Predictive Analytics' }); toast(`${need.length} intervention task(s) created`, 'zap'); load(); } catch (e) { fail(e); } };
    };
    load();
  }
});

/* ===== Enterprise BI ===== */
VIEWS.bi = m => {
  const col = [C.b, C.t, C.v, C.a];
  let series = {}, months = [], on = new Set(['Enrollment']);
  const draw = () => { const keys = Object.keys(series).filter(k => on.has(k)); return keys.length && months.length > 1 ? areaChart(months.map(mo => new Date(mo + '-01T00:00:00').toLocaleDateString(undefined, { month: 'short', year: '2-digit' })), keys.map(k => ({ name: k, data: series[k].map(x => x == null ? 0 : x), color: col[Object.keys(series).indexOf(k)] })), { h: 300, fill: false, fmtY: x => Math.round(x).toLocaleString(), label: 'Metric trend' }) : empty('bars', 'Not enough history', 'Trends appear after records span at least two months.'); };
  return {
    html: page(m, `<section class="card rise" style="--i:1"><div class="card-h"><div><h3>Trend builder</h3><small>Monthly values computed from stored records (last 12 months)</small></div><div class="r"><button class="btn sm" id="bi-csv">${icon('dl', 16)}Excel (CSV)</button><button class="btn sm pri" id="bi-pdf">${icon('dl', 16)}PDF</button></div></div><div class="chips" id="mc" style="margin-bottom:14px"></div><div id="bc">${loading()}</div></section>
    <div class="grid g3" id="bi-r">${loading()}</div>
    <section class="card rise" style="--i:5"><div class="card-h"><div><h3>Campus comparison</h3><small>Enrollment, attendance, GPA and fee collection</small></div></div><div class="tw" id="bi-c">${loading()}</div></section>`),
    init: async v => {
      let d, studs, att, inv;
      try { [d, studs, att, inv] = await Promise.all([API.dashboard(), API.list('students'), API.list('attendance'), API.list('invoices')]); }
      catch (e) { $('#bc', v).innerHTML = empty('alert', 'Could not load', esc(e.message)); return; }
      const now = new Date(); months = Array.from({ length: 12 }, (_, i) => { const x = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return localISO(x).slice(0, 7); });
      const first = [studs.map(s => (s.admissionDate || s.createdAt || '').slice(0, 7)), att.map(a => (a.date || '').slice(0, 7)), inv.map(i => (i.dueDate || i.createdAt || '').slice(0, 7))].flat().filter(Boolean).sort()[0];
      if (first) months = months.filter(mo => mo >= first);
      series = {
        Enrollment: months.map(mo => studs.filter(s => (s.admissionDate || s.createdAt || '').slice(0, 7) <= mo && (!s.status || s.status === 'Active' || (s.updatedAt || '').slice(0, 7) > mo)).length),
        'Attendance %': months.map(mo => { const r = att.filter(a => (a.date || '').slice(0, 7) === mo).flatMap(a => a.records || []); return r.length ? Math.round(r.filter(x => x.status !== 'A').length / r.length * 1000) / 10 : null; }),
        'Fees collected': months.map(mo => inv.filter(i => invStatus(i) === 'Paid' && String(i.paidAt || i.dueDate || '').slice(0, 7) === mo).reduce((a, i) => a + Number(i.amount || 0), 0)),
        'Fees invoiced': months.map(mo => inv.filter(i => i.status !== 'Cancelled' && String(i.dueDate || i.createdAt || '').slice(0, 7) === mo).reduce((a, i) => a + Number(i.amount || 0), 0))
      };
      $('#mc', v).innerHTML = Object.keys(series).map((k, i) => `<button class="chip ${on.has(k) ? 'on' : ''}" data-m="${k}"><i style="width:10px;height:10px;border-radius:4px;background:${col[i]}"></i>${k}</button>`).join('');
      $('#bc', v).innerHTML = draw(); wireCharts(v);
      $('#mc', v).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m; if (on.has(k)) { if (on.size > 1) on.delete(k); } else on.add(k); b.classList.toggle('on', on.has(k)); $('#bc', v).innerHTML = draw(); wireCharts($('#bc', v)); };
      const all = studs.length, act = studs.filter(s => !s.status || s.status === 'Active').length, left = studs.filter(s => s.status === 'Withdrawn' || s.status === 'Transferred').length, grad = studs.filter(s => s.status === 'Graduated').length;
      const rings = [['Student retention', act + left ? Math.round(act / (act + left) * 100) : null, C.b, `${left} withdrawn/transferred`], ['Average attendance', d.kpis.attendance, C.t, `${d.kpis.attendanceSessions} day(s) of registers`], ['Fee collection', d.kpis.feesCollected, C.a, `${d.kpis.invoiceCount} invoice(s)`]];
      $('#bi-r', v).innerHTML = rings.map((x, i) => `<div class="card rise hov" style="--i:${i + 2};display:flex;align-items:center;gap:18px">${x[1] == null ? `<div class="ring" style="width:92px;height:92px;display:grid;place-items:center;border-radius:50%;border:10px solid var(--line)"><b class="muted">—</b></div>` : ring(Math.round(x[1]), { size: 92, thick: 10, color: x[2], suf: '%' })}<div><h3>${x[0]}</h3><span class="note">${x[3]}</span></div></div>`).join('');
      $('#bi-c', v).innerHTML = d.campusStats.length ? `<table><thead><tr><th>Campus</th><th>Students</th><th>Capacity</th><th>Attendance</th><th>Avg GPA</th><th>Fees collected</th></tr></thead><tbody>${d.campusStats.map((c, i) => `<tr style="--i:${i}"><td><b>${esc(c.name)}</b></td><td class="num">${c.students}</td><td class="num">${c.capacity ? Math.round(c.students / c.capacity * 100) + '% of ' + c.capacity : '—'}</td><td>${c.att == null ? '—' : `<div style="display:flex;gap:8px;align-items:center"><b class="num">${c.att}%</b><div class="bar-s" style="width:80px"><i style="width:${c.att}%"></i></div></div>`}</td><td class="num">${gpaTxt(c.gpa)}</td><td>${c.fees == null ? '—' : `<span class="pill ${c.fees >= 85 ? 'lo' : 'md'}">${c.fees}%</span>`}</td></tr>`).join('')}</tbody></table>` : empty('building', 'No campuses yet', 'Add campuses to compare them.');
      $('#bi-csv', v).onclick = () => { download(`analytics-${localISO()}.csv`, toCSV(['Month', ...Object.keys(series)], months.map((mo, i) => [mo, ...Object.keys(series).map(k => series[k][i])])) + '\n\n' + toCSV(['Campus', 'Students', 'Capacity', 'Attendance %', 'Avg GPA', 'Fees %'], d.campusStats.map(c => [c.name, c.students, c.capacity, c.att, c.gpa, c.fees])), 'text/csv'); toast('Analytics exported', 'dl'); };
      $('#bi-pdf', v).onclick = () => window.print();
      void grad; void all;
    }
  };
};

/* ===== Next-generation features hub ===== */
VIEWS.wow = m => {
  const cards = [['School Assistant', 'Ask your data in plain English.', 'sparkles', 'vi', "data-route='m32'", 'Open'], ['Live Campus', 'Today\'s registers, visitors, clinic and alerts.', 'layers', 'tl', "data-route='live'", 'Open'], ['Early Intervention Engine', 'Flags students who need help early.', 'zap', 'ro', "data-route='m26'", 'Open'], ['Command Center', 'Academics, finance, safety and staffing in one view.', 'grid', 'bl', "data-route='home'", 'Open'], ['One-Tap Emergency Mode', 'Raise an alert for selected groups or everyone.', 'alert', 'ro', "id='sosb'", 'Open'], ['Parent Insights', 'Plain-language progress summaries.', 'users', 'am', "data-route='m13'", 'Open']];
  return {
    html: page(m, `<div class="grid g3">${cards.map((c, i) => `<div class="card wow hov rise" style="--i:${i + 1}"><div class="gl" style="background:var(--c-${['violet', 'teal', 'rose', 'brand', 'rose', 'amber'][i]})"></div><span class="ic-b tone-${c[3]}" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center">${icon(c[2], 22)}</span><h3>${c[0]}</h3><p>${c[1]}</p><div><button class="btn sm" ${c[4]}>${c[5]}${icon('up', 14)}</button></div></div>`).join('')}</div>
    <div class="split rev"><section class="card rise" style="--i:7"><div class="card-h"><div><h3>Student Success Score</h3><small>Weighted blend of academics, attendance and conduct</small></div><div class="r" id="ss-pick"></div></div><div class="gauge-wrap" id="gg"></div><div style="display:grid;gap:10px;margin-top:10px" id="sl"></div><p class="note" id="ss-note"></p></section>
    <div style="display:grid;gap:20px"><section class="card rise" style="--i:8"><div class="card-h"><div><h3>Parent Insights</h3><small>Generated from the selected student's records</small></div></div><div class="card" style="background:var(--brand-soft);border-color:transparent"><p style="font-size:1.02rem;line-height:1.65" id="pi">Select a student.</p></div></section>
    <section class="card rise" style="--i:10"><div class="card-h"><div><h3>Automated Workflow Engine</h3><small id="wf-d"></small></div><button class="btn pri sm r" id="runwf">${icon('play', 16)}Run now</button></div><div class="wf" id="wf">${[['Attendance below threshold', 'eye'], ['Flag for counselor', 'user'], ['Record guardian follow-up', 'mail'], ['Create intervention task', 'zap']].map((x, i) => (i ? '<div class="wl"><i></i></div>' : '') + `<div class="wn">${icon(x[1], 18)}${x[0]}</div>`).join('')}</div><div class="note" id="wlog" style="margin-top:14px"></div></section></div></div>`),
    init: async v => {
      $('#sosb', v).onclick = openSOS;
      const th = Number((st.settings.workflow || {}).threshold) || 85;
      $('#wf-d', v).textContent = `If attendance < ${th}% → flag counselor → note guardian → create intervention task`;
      const W = Object.assign({ Academics: 50, Attendance: 35, Conduct: 15 }, st.settings.successWeights || {});
      $('#sl', v).innerHTML = Object.entries(W).map(([k, x]) => `<label class="field"><span style="display:flex;justify-content:space-between">${k}<b class="sv">${x}</b></span><input type="range" min="0" max="100" value="${x}" data-k="${k}"></label>`).join('');
      let cur = null, incidents = [];
      try { incidents = await API.list('incidents'); } catch (e) { }
      const g = () => {
        const w = {}; $$('#sl input', v).forEach(i => { w[i.dataset.k] = +i.value; $('.sv', i.parentElement).textContent = i.value; });
        if (!cur) { $('#gg', v).innerHTML = empty('target', 'No student selected', 'Add students to compute a success score.'); return; }
        const conductN = incidents.filter(x => x.studentId === cur.id && x.type === 'Discipline').length;
        const sc = { Academics: cur.gpa == null ? null : cur.gpa / 4 * 100, Attendance: cur.att, Conduct: Math.max(0, 100 - conductN * 20) };
        const parts = Object.keys(w).filter(k => sc[k] != null && w[k] > 0), tw = parts.reduce((a, k) => a + w[k], 0);
        if (!tw) { $('#gg', v).innerHTML = empty('target', 'Not enough data', `${esc(cur.name)} needs attendance or grades for a score.`); $('#ss-note', v).textContent = ''; return; }
        const s = parts.reduce((a, k) => a + sc[k] * w[k], 0) / tw;
        $('#gg', v).innerHTML = ring(Math.round(s), { size: 190, thick: 16, color: s >= 75 ? C.g : s >= 60 ? C.a : C.r });
        $('#ss-note', v).textContent = `${cur.name}: academics ${sc.Academics == null ? 'n/a' : Math.round(sc.Academics)}, attendance ${sc.Attendance == null ? 'n/a' : Math.round(sc.Attendance)}, conduct ${sc.Conduct} (${conductN} discipline record(s)).`;
      };
      let saveT; $('#sl', v).addEventListener('input', () => { g(); clearTimeout(saveT); saveT = setTimeout(() => { const w = {}; $$('#sl input', v).forEach(i => w[i.dataset.k] = +i.value); API.saveSettings({ successWeights: w }).catch(fail); }, 800); });
      await studentPicker(v, '#ss-pick', s => { cur = s; g(); $('#pi', v).textContent = s ? parentSummary(s) : 'Add students to generate parent insights.'; });
      $('#runwf', v).onclick = async e => {
        const n = $$('.wn', v), l = $$('.wl', v), log = $('#wlog', v); e.currentTarget.disabled = true;
        n.forEach(x => x.classList.remove('on', 'done')); l.forEach(x => x.classList.remove('on')); log.textContent = 'Running…';
        try {
          const r = await runWorkflow();
          n.forEach((x, i) => setTimeout(() => { if (i) { n[i - 1].classList.replace('on', 'done'); l[i - 1].classList.add('on'); } x.classList.add('on'); if (i === n.length - 1) setTimeout(() => x.classList.replace('on', 'done'), 500); }, i * 500));
          log.innerHTML = `✓ Checked ${r.checked} student(s)<br>✓ ${r.hit.length} below ${th}%${r.hit.length ? ': ' + r.hit.slice(0, 8).map(s => esc(s.name) + ' (' + s.att + '%)').join(', ') + (r.hit.length > 8 ? '…' : '') : ''}<br>✓ ${r.created.length} new intervention task(s) created${r.hit.length - r.created.length ? `; ${r.hit.length - r.created.length} already had open tasks` : ''}`;
          toast('Workflow completed', 'check');
        } catch (err) { log.textContent = 'Failed: ' + err.message; }
        e.currentTarget.disabled = false;
      };
    }
  };
};

/* ===== Mobile app preview (selected student's real data) ===== */
VIEWS.mob = m => {
  let cur = null, books = [], invs = [], buses = [];
  const scr = {
    home: () => `<div><small class="note">Family view</small><h3 style="font-size:1.2rem">${esc(cur.guardian || 'Guardian')}</h3></div><div class="idc" style="padding:14px"><div style="display:flex;justify-content:space-between;gap:8px"><div style="display:grid;align-content:space-between"><div style="font:800 .6rem var(--font-b);letter-spacing:.12em">DIGITAL ID</div><div><b style="font:700 1.05rem var(--font-d)">${esc(cur.name)}</b><div style="font-size:.7rem;opacity:.9">${esc(cur.studentId)} · Grade ${esc(cur.grade)}</div></div></div>${qrImg('STUDENT:' + cur.studentId, 62)}</div></div><div class="mini-c" style="display:flex;gap:12px;align-items:center">${cur.att == null ? '' : ring(cur.att, { size: 50, thick: 6, color: cur.att < 90 ? C.a : C.g, suf: '%' })}<div><b>Attendance</b><div class="note">${cur.att == null ? 'Not recorded yet' : cur.absences + ' absence(s), ' + cur.lates + ' late'}</div></div></div><div class="mini-c"><b>Summary</b><p class="note" style="margin-top:4px">${esc(parentSummary(cur))}</p></div>`,
    bus: () => { const b = buses.find(x => x.busNo === cur.transport); return `<h3>Transport</h3>${b ? `<div class="mini-c"><b>Bus ${esc(b.busNo)}</b><div class="note">${esc(b.route || '')}</div><div class="stat-row"><span class="note">Status</span><span class="pill ${b.status === 'On route' ? 'lo' : 'md'}">${esc(b.status || '—')}</span></div><div class="stat-row"><span class="note">Driver</span><b>${esc(b.driver || '—')}</b></div><div class="stat-row"><span class="note">Driver phone</span><b>${esc(b.driverPhone || '—')}</b></div></div>` : `<div class="mini-c note">${cur.transport ? 'Bus ' + esc(cur.transport) + ' is not registered in Transportation.' : 'No bus assigned to this student.'}</div>`}`; },
    grades: () => `<h3>Grades</h3>${(cur.subjects || []).length ? cur.subjects.map(g => `<div class="mini-c"><div style="display:flex;justify-content:space-between;align-items:center"><b>${esc(g.subject)}</b><span class="grade ${g.letter}" style="width:30px;height:30px;font-size:.85rem">${g.letter}</span></div><div class="bar-s" style="margin-top:8px"><i style="width:${g.total}%"></i></div></div>`).join('') : '<div class="mini-c note">No grades recorded yet.</div>'}`,
    pay: () => { const due = invs.filter(i => (i.student === cur.name) && ['Pending', 'Overdue'].includes(invStatus(i))); return `<h3>Fees</h3>${due.length ? due.map(i => `<div class="mini-c"><div class="note">${esc(i.description || i.invoiceNo)} · due ${fmtDate(i.dueDate)}</div><div style="font:700 1.6rem var(--font-d)">${money(i.amount)}</div><span class="pill ${stCls(invStatus(i))}">${invStatus(i)}</span></div>`).join('') : '<div class="mini-c note">Nothing due. All invoices for this student are settled.</div>'}`; }
  };
  const tabs = { home: ['home', 'Home'], bus: ['bus', 'Bus'], grades: ['bars', 'Grades'], pay: ['wallet', 'Fees'] };
  return {
    html: page(m, `<div class="split rev"><section class="card rise" style="--i:1;background:linear-gradient(160deg,var(--brand-soft),var(--surface))"><div id="mob-pick" style="margin-bottom:12px"></div><div class="phone"><div class="screen"><div class="sbody" id="sb">${loading()}</div><nav class="sbar">${Object.entries(tabs).map(([k, t], i) => `<button class="${i ? '' : 'on'}" data-t="${k}">${icon(t[0], 20)}${t[1]}</button>`).join('')}</nav></div></div></section>
    <section class="card rise" style="--i:2"><div class="card-h"><h3>About this preview</h3></div><div class="list">${[['Live records', 'Every screen reads the selected student\'s data from the database', 'folder', 'bl'], ['Digital ID with real QR', 'The QR encodes the student ID and can be scanned at the gate', 'scan', 'tl'], ['Fees', 'Pending and overdue invoices for the student', 'wallet', 'am'], ['Native apps', 'Publishing iOS/Android apps requires a separate mobile build; this page previews the content', 'phone', 'vi']].map(x => `<div class="li"><div class="ic-b tone-${x[3]}">${icon(x[2], 18)}</div><div class="tx"><b>${x[0]}</b><small>${x[1]}</small></div></div>`).join('')}</div></section></div>`),
    init: async v => {
      let tab = 'home';
      const paint = () => { const s = $('#sb', v); s.innerHTML = cur ? scr[tab]() : empty('users', 'No students yet', 'Add a student to preview the app.'); s.scrollTop = 0; wireCharts(s); };
      try { [invs, buses] = await Promise.all([API.list('invoices'), API.list('buses')]); } catch (e) { }
      await studentPicker(v, '#mob-pick', s => { cur = s; paint(); });
      $('.sbar', v).onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; $$('.sbar button', v).forEach(x => x.classList.remove('on')); b.classList.add('on'); tab = b.dataset.t; paint(); };
      void books;
    }
  };
};
