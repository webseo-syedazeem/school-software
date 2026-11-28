// School assistant: answers plain-English questions from the live database.
// It is a rule-based query engine (no external AI service) — every number it returns is computed from stored records.
import { buildDashboard, enrichedStudents, loadAll, invoiceStatus, isActive } from '../../lib/analytics';
import { withAuth, readBody } from '../../lib/auth';

const pct = v => (v == null ? 'not recorded' : v + '%');
const gpaTxt = v => (v == null ? 'not recorded' : Number(v).toFixed(2));
const row = s => ({ id: s.id, name: s.name, studentId: s.studentId, grade: s.grade, campus: s.campus, att: s.att, gpa: s.gpa, risk: s.risk, reasons: s.riskReasons });

export function parentSummary(s) {
  const first = String(s.name || '').split(' ')[0] || 'Your child';
  const parts = [];
  if (s.att == null) parts.push(`No attendance has been recorded for ${first} yet.`);
  else if (s.att >= 95) parts.push(`${first}'s attendance is excellent at ${s.att}%.`);
  else if (s.att >= 90) parts.push(`${first}'s attendance is ${s.att}%, which is good; a few more days in school would help.`);
  else parts.push(`${first}'s attendance is ${s.att}% with ${s.absences} absence(s) recorded — regular attendance is the biggest lever for progress.`);
  const strong = (s.subjects || []).filter(x => x.total >= 80).map(x => x.subject);
  const weak = (s.subjects || []).filter(x => x.total < 70).map(x => x.subject);
  if (strong.length) parts.push(`Strong results in ${strong.join(', ')}.`);
  if (weak.length) parts.push(`Extra support is recommended in ${weak.join(', ')}.`);
  if (s.gpa != null) parts.push(`Current GPA: ${Number(s.gpa).toFixed(2)}.`);
  if (!strong.length && !weak.length && s.gpa == null) parts.push('No grades have been entered yet.');
  parts.push('Please contact the school if you would like to discuss a plan together.');
  return parts.join(' ');
}

function findStudent(list, q) {
  const s = q.toLowerCase();
  return list.find(x => s.includes(String(x.name || '').toLowerCase())) ||
    list.find(x => x.studentId && s.includes(String(x.studentId).toLowerCase())) ||
    list.find(x => { const parts = String(x.name || '').toLowerCase().split(' ').filter(p => p.length > 2); return parts.length && parts.every(p => s.includes(p)); });
}

async function answer(q) {
  const s = q.toLowerCase();
  const all = await enrichedStudents();
  const students = all.filter(isActive);
  if (!students.length && !/report|fee|invoice|bus|admission|applica/.test(s)) {
    return { type: 'text', text: 'There are no student records yet. Add students in the Student Information System (or import a CSV) and I can answer questions about attendance, grades, risk and more.' };
  }

  if (/(parent|summary|progress)/.test(s)) {
    const st = findStudent(all, q);
    if (!st) return { type: 'text', text: 'Which student? Include the student\'s full name or ID, for example: "Parent summary for ' + (students[0] ? students[0].name : 'Ali Khan') + '".' };
    return { type: 'parent_summary', text: `Parent-friendly summary for <b>${st.name}</b> (Grade ${st.grade}${st.campus ? ', ' + st.campus : ''}):`, summary: parentSummary(st), guardian: st.guardian || '', studentId: st.id };
  }

  const m = s.match(/(\d{2})\s*%?/);
  if (/attendance/.test(s) && /(below|under|less|lower|<|drop|declin)/.test(s)) {
    const th = m ? Number(m[1]) : 85;
    let list = students.filter(x => x.att != null && x.att < th);
    if (/(grade|gpa|declin|falling)/.test(s.replace(/attendance/g, ''))) list = list.filter(x => x.gpa != null && x.gpa < 2.5);
    const noData = students.filter(x => x.att == null).length;
    return { type: 'table', text: `I found <b>${list.length}</b> student(s) with attendance below ${th}%${list.length && /(grade|gpa)/.test(s) ? ' and a GPA under 2.50' : ''}.${noData ? ` (${noData} student(s) have no attendance recorded yet.)` : ''}`, students: list.sort((a, b) => a.att - b.att).map(row) };
  }

  if (/risk/.test(s)) {
    const scored = students.filter(x => x.risk != null);
    const hi = scored.filter(x => x.risk >= 60), md = scored.filter(x => x.risk >= 35 && x.risk < 60);
    const byCampus = {};
    hi.forEach(x => { const k = x.campus || 'Unassigned'; byCampus[k] = (byCampus[k] || 0) + 1; });
    return { type: 'table', text: `<b>${hi.length}</b> student(s) are at high risk and <b>${md.length}</b> at medium risk, out of ${scored.length} with attendance or grade data.${Object.keys(byCampus).length ? ' High risk by campus: ' + Object.entries(byCampus).map(([k, v]) => `${k} ${v}`).join(', ') + '.' : ''}`, students: hi.concat(md).sort((a, b) => b.risk - a.risk).map(row) };
  }

  if (/(report|monthly)/.test(s)) {
    const d = await buildDashboard();
    return { type: 'report', text: 'Here is the performance report compiled from your current records.', report: d };
  }

  if (/(fee|financ|invoice|collect|tuition|outstanding)/.test(s)) {
    const d = await buildDashboard();
    if (!d.kpis.invoiceCount) return { type: 'text', text: 'No invoices have been created yet. Add invoices in Finance & School Accounting.' };
    return { type: 'text', text: `${d.kpis.feesCollected}% of invoiced fees are collected across ${d.kpis.invoiceCount} invoice(s). Paid: ${d.fees.paid.toLocaleString()}, pending: ${d.fees.pending.toLocaleString()}, overdue: ${d.fees.overdue.toLocaleString()} (${d.fees.overdueCount} overdue invoice(s)).` };
  }

  if (/(bus|transport)/.test(s)) {
    const { buses } = await loadAll(['buses']);
    if (!buses.length) return { type: 'text', text: 'No buses are registered yet. Add them in Transportation Management.' };
    const on = buses.filter(b => b.status === 'On route').length, mt = buses.filter(b => b.status === 'Maintenance').length;
    const over = buses.filter(b => Number(b.capacity) && Number(b.riders) > Number(b.capacity));
    return { type: 'text', text: `${on} of ${buses.length} bus(es) are on route; ${mt} in maintenance.${over.length ? ' Over capacity: ' + over.map(b => b.busNo).join(', ') + '.' : ''}` };
  }

  if (/(admission|applica|applicant)/.test(s)) {
    const { admissions } = await loadAll(['admissions']);
    const stages = ['Applied', 'Screening', 'Interview', 'Entrance test', 'Committee', 'Offer sent', 'Enrolled', 'Waitlist'];
    const c = stages.map((n, i) => `${n}: ${admissions.filter(a => (a.stage || 0) === i).length}`);
    return { type: 'text', text: admissions.length ? `${admissions.length} application(s). ${c.join(' · ')}.` : 'No applications yet.' };
  }

  if (/(enrol|how many students|number of students|count)/.test(s)) {
    const byGrade = {};
    students.forEach(x => { byGrade[x.grade] = (byGrade[x.grade] || 0) + 1; });
    const byCampus = {};
    students.forEach(x => { const k = x.campus || 'Unassigned'; byCampus[k] = (byCampus[k] || 0) + 1; });
    return { type: 'text', text: `<b>${students.length}</b> active student(s). By campus: ${Object.entries(byCampus).map(([k, v]) => `${k} ${v}`).join(', ')}. By grade: ${Object.entries(byGrade).sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true })).map(([k, v]) => `G${k}: ${v}`).join(', ')}.` };
  }

  if (/(gpa|grade average|top student|best)/.test(s)) {
    const g = students.filter(x => x.gpa != null).sort((a, b) => b.gpa - a.gpa);
    if (!g.length) return { type: 'text', text: 'No grades have been recorded yet. Enter scores in the Gradebook.' };
    return { type: 'table', text: `Top students by GPA (${g.length} with grades):`, students: g.slice(0, 10).map(row) };
  }

  const st = findStudent(all, q);
  if (st) return { type: 'table', text: `${st.name}: attendance ${pct(st.att)}, GPA ${gpaTxt(st.gpa)}, risk ${st.risk == null ? 'not scored' : st.risk}${st.riskReasons.length ? ' (' + st.riskReasons.join('; ') + ')' : ''}.`, students: [row(st)] };

  return { type: 'text', text: 'I can answer questions about attendance (e.g. "attendance below 85%"), academic risk, GPA, enrollment counts, admissions, fees, transport, a specific student by name, parent summaries and monthly reports.' };
}

export default withAuth(async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ success: false, error: 'Method not allowed' }); }
  const q = String(readBody(req).query || '').slice(0, 500).trim();
  if (!q) return res.status(400).json({ success: false, error: 'query is required' });
  return res.json({ success: true, ...(await answer(q)) });
});
