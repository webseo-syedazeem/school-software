// Derived metrics computed only from records that exist in the database.
// Nothing here invents numbers: when there is no data a metric is null.
import { repo, isConnected, getSettings } from './db';

export const letter = p => (p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F');
export const POINTS = { A: 4, B: 3, C: 2, D: 1, F: 0 };
const r1 = n => Math.round(n * 10) / 10;
const r2 = n => Math.round(n * 100) / 100;
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export const isActive = s => !s.status || s.status === 'Active';
export const today = () => new Date().toISOString().slice(0, 10);

export function bookTotal(book, row) {
  const w = (book.weights || []).map(x => Number(x.w) || 0);
  let sum = 0, wsum = 0;
  (row.scores || []).forEach((v, i) => {
    if (v === '' || v == null || isNaN(Number(v)) || !w[i]) return;
    sum += Math.max(0, Math.min(100, Number(v))) * w[i];
    wsum += w[i];
  });
  return wsum ? sum / wsum : null;
}

export function enrichStudents(students, attendance = [], gradebooks = []) {
  const att = {};
  attendance.forEach(doc => (doc.records || []).forEach(r => {
    if (!r.studentId) return;
    const a = att[r.studentId] || (att[r.studentId] = { p: 0, a: 0, l: 0, history: [] });
    if (r.status === 'A') a.a++; else if (r.status === 'L') a.l++; else a.p++;
    a.history.push({ date: doc.date, status: r.status, classLabel: doc.classLabel });
  }));
  const gb = {};
  gradebooks.forEach(b => (b.rows || []).forEach(r => {
    const t = bookTotal(b, r);
    if (t == null || !r.studentId) return;
    (gb[r.studentId] || (gb[r.studentId] = [])).push({ subject: b.subject || b.title, book: b.title, bookId: b.id, total: r1(t), letter: letter(t) });
  }));
  return students.map(s => {
    const a = att[s.id];
    const sessions = a ? a.p + a.a + a.l : 0;
    const attPct = sessions ? r1(((a.p + a.l) / sessions) * 100) : null;
    const subjects = gb[s.id] || [];
    const gpaCalc = subjects.length ? r2(avg(subjects.map(x => POINTS[x.letter]))) : null;
    const manual = s.gpa !== undefined && s.gpa !== null && s.gpa !== '' && !isNaN(Number(s.gpa)) ? Number(s.gpa) : null;
    const gpa = gpaCalc != null ? gpaCalc : manual;
    let risk = null; const reasons = [];
    if (attPct != null || gpa != null) {
      let sc = 0;
      if (attPct != null && attPct < 95) { sc += Math.min(60, (95 - attPct) * 4); if (attPct < 90) reasons.push(`attendance ${attPct}%`); }
      if (gpa != null && gpa < 3.2) { sc += Math.min(50, (3.2 - gpa) * 30); if (gpa < 2.5) reasons.push(`GPA ${gpa.toFixed(2)}`); }
      const failing = subjects.filter(x => x.total < 60);
      if (failing.length) { sc += 10 * failing.length; reasons.push(`failing ${failing.map(f => f.subject).join(', ')}`); }
      risk = Math.max(0, Math.min(100, Math.round(sc)));
    }
    return {
      ...s, att: attPct, attSessions: sessions, absences: a ? a.a : 0, lates: a ? a.l : 0,
      attHistory: a ? a.history.sort((x, y) => (x.date < y.date ? 1 : -1)).slice(0, 60) : [],
      gpa, gpaManual: manual, gpaSource: gpaCalc != null ? 'gradebook' : manual != null ? 'manual' : null, subjects, risk, riskReasons: reasons
    };
  });
}

export async function loadAll(names) {
  const out = {};
  await Promise.all(names.map(async n => { out[n] = await (await repo(n)).list({ sort: '-createdAt' }); }));
  return out;
}

export async function enrichedStudents(campus) {
  const d = await loadAll(['students', 'attendance', 'gradebooks']);
  let list = enrichStudents(d.students, d.attendance, d.gradebooks);
  if (campus) list = list.filter(s => s.campus === campus);
  return list;
}

export function invoiceStatus(inv, t = today()) {
  if (inv.status === 'Paid' || inv.status === 'Cancelled') return inv.status;
  if (inv.dueDate && inv.dueDate < t) return 'Overdue';
  return inv.status || 'Pending';
}

export async function buildDashboard(campus = '', t = today()) {
  const names = ['students', 'attendance', 'gradebooks', 'admissions', 'invoices', 'campuses', 'teachers', 'staff', 'buses',
    'emergencyalerts', 'incidents', 'visitors', 'nursevisits', 'interventions', 'activities', 'books'];
  const d = await loadAll(names);
  const byCampus = x => !campus || x.campus === campus;
  const all = enrichStudents(d.students, d.attendance, d.gradebooks).filter(byCampus);
  const students = all.filter(isActive);
  const attVals = students.map(s => s.att).filter(v => v != null);
  const gpaVals = students.map(s => s.gpa).filter(v => v != null);
  const invoices = d.invoices.filter(byCampus).filter(i => i.status !== 'Cancelled');
  const sumBy = (arr, st) => arr.filter(i => invoiceStatus(i, t) === st).reduce((a, i) => a + (Number(i.amount) || 0), 0);
  const paid = sumBy(invoices, 'Paid'), pending = sumBy(invoices, 'Pending'), overdue = sumBy(invoices, 'Overdue');
  const totalInv = paid + pending + overdue;
  const buses = d.buses.filter(byCampus);
  const activeAlerts = d.emergencyalerts.filter(a => a.active);
  const openIncidents = d.incidents.filter(byCampus).filter(i => i.status && i.status !== 'Closed' && i.type !== 'Drill');
  const attendanceDocs = d.attendance.filter(byCampus);
  // attendance trend: % present per date (last 10 dates with registers)
  const perDate = {};
  attendanceDocs.forEach(doc => (doc.records || []).forEach(r => {
    const x = perDate[doc.date] || (perDate[doc.date] = { n: 0, p: 0 });
    x.n++; if (r.status !== 'A') x.p++;
  }));
  const dates = Object.keys(perDate).sort().slice(-10);
  const trend = dates.map(dt => ({ date: dt, pct: r1((perDate[dt].p / perDate[dt].n) * 100) }));
  const todayAtt = perDate[t] ? r1((perDate[t].p / perDate[t].n) * 100) : null;
  const campusNames = d.campuses.map(c => c.name);
  all.forEach(s => { if (s.campus && !campusNames.includes(s.campus)) campusNames.push(s.campus); });
  const campusStats = campusNames.filter(n => !campus || n === campus).map(n => {
    const cs = students.filter(s => s.campus === n);
    const ca = cs.map(s => s.att).filter(v => v != null), cg = cs.map(s => s.gpa).filter(v => v != null);
    const ci = d.invoices.filter(i => i.campus === n && i.status !== 'Cancelled');
    const cp = ci.filter(i => invoiceStatus(i, t) === 'Paid').reduce((a, i) => a + (Number(i.amount) || 0), 0);
    const ct = ci.reduce((a, i) => a + (Number(i.amount) || 0), 0);
    const meta = d.campuses.find(c => c.name === n) || {};
    return { name: n, students: cs.length, capacity: Number(meta.capacity) || null, att: ca.length ? r1(avg(ca)) : null, gpa: cg.length ? r2(avg(cg)) : null, fees: ct ? Math.round((cp / ct) * 100) : null };
  });
  const guardians = new Set(students.map(s => (s.guardianPhone || s.guardianEmail || s.guardian || '').trim().toLowerCase()).filter(Boolean));
  const openInterventions = d.interventions.filter(i => i.status !== 'Closed');
  return {
    connected: await isConnected(),
    settings: await getSettings(),
    counts: {
      students: students.length, allStudents: all.length, campuses: d.campuses.length, teachers: d.teachers.filter(byCampus).length,
      staff: d.staff.filter(byCampus).length, buses: buses.length, admissions: d.admissions.length, guardians: guardians.size,
      applicantsOpen: d.admissions.filter(a => (a.stage || 0) < 6).length, books: d.books.length,
      visitorsOnSite: d.visitors.filter(byCampus).filter(v => v.status === 'Checked in').length,
      nurseToday: d.nursevisits.filter(v => (v.date || (v.createdAt || '').slice(0, 10)) === t).length,
      registersToday: attendanceDocs.filter(a => a.date === t).length, openInterventions: openInterventions.length
    },
    kpis: {
      attendance: attVals.length ? r1(avg(attVals)) : null, attendanceToday: todayAtt, attendanceSessions: dates.length,
      avgGpa: gpaVals.length ? r2(avg(gpaVals)) : null, gpaCount: gpaVals.length,
      feesCollected: totalInv ? Math.round((paid / totalInv) * 100) : null, invoiceCount: invoices.length,
      busesOnRoute: buses.filter(b => b.status === 'On route').length, busesTotal: buses.length,
      openIncidents: activeAlerts.length + openIncidents.length, activeAlerts: activeAlerts.length,
      riskCount: students.filter(s => s.risk != null && s.risk >= 60).length
    },
    fees: { paid, pending, overdue, total: totalInv, overdueCount: invoices.filter(i => invoiceStatus(i, t) === 'Overdue').length },
    trend, campusStats,
    topRisk: students.filter(s => s.risk != null && s.risk >= 35).sort((a, b) => b.risk - a.risk).slice(0, 6)
      .map(s => ({ id: s.id, name: s.name, grade: s.grade, campus: s.campus, att: s.att, gpa: s.gpa, risk: s.risk, reasons: s.riskReasons, hasIntervention: openInterventions.some(i => i.studentId === s.id) })),
    alerts: activeAlerts,
    activities: d.activities.slice(0, 12)
  };
}
