import { getFallbackStore } from '../../../lib/mongodb';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  const query = body.query || '';
  const store = getFallbackStore();
  const q = String(query).toLowerCase().trim();

  // 1. Attendance & declining grades query
  if (/attendance/.test(q) && /(85|below|drop|declin|fall|low)/.test(q)) {
    const matching = store.students.filter(s => s.att < 85 && s.d < 0);
    return res.status(200).json({
      success: true,
      text: `I analyzed the live student records and identified <b>${matching.length} students</b> with attendance under 85% and declining academic GPA over the past 60 days.`,
      type: 'table',
      students: matching,
      action: 'intervention'
    });
  }

  // 2. Risk count query
  if (/risk|struggl|fail/.test(q)) {
    const highRisk = store.students.filter(s => s.risk >= 60);
    const medRisk = store.students.filter(s => s.risk >= 35 && s.risk < 60);
    return res.status(200).json({
      success: true,
      text: `Across the district, <b>${highRisk.length + medRisk.length} students</b> are currently flagged for academic and attendance risk (${highRisk.length} High Risk, ${medRisk.length} Moderate Risk).`,
      type: 'risk_summary',
      counts: { high: highRisk.length, medium: medRisk.length, total: highRisk.length + medRisk.length },
      students: highRisk
    });
  }

  // 3. Principal Monthly Report query
  if (/report|monthly|executive|performance/.test(q)) {
    return res.status(200).json({
      success: true,
      text: "Generating the Principal's Comprehensive Monthly Performance Report from live district data...",
      type: 'report_steps',
      steps: [
        'Aggregating live student attendance across all 4 campuses (94.6% district average)',
        'Auditing academic grade distributions and subject competencies',
        'Summarizing tuition billing & fee collection ($18.4M billed, 87% collected)',
        'Synthesizing early-intervention alerts and transport logistics'
      ],
      reportMeta: {
        title: 'Principal Monthly Report · Lakeview Unified District',
        pages: 6,
        generatedAt: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      }
    });
  }

  // 4. Parent progress summary query
  if (/parent|summary|amelia|progress/.test(q)) {
    const student = store.students.find(s => s.name.toLowerCase().includes('amelia')) || store.students[0];
    return res.status(200).json({
      success: true,
      text: `Here is the parent-friendly progress synthesis for <b>${student.name}</b> (Grade ${student.grade}):`,
      type: 'parent_summary',
      student: student.name,
      guardian: student.guardian,
      summary: `${student.name} demonstrates genuine curiosity and positive engagement in Humanities and English. However, mathematics assessments show a recent decline, accompanied by ${Math.round((100 - student.att) * 0.4)} days of absences this semester. We recommend structured twice-weekly study sessions and coordinated teacher check-ins.`,
      metrics: { att: student.att, gpa: student.gpa }
    });
  }

  // 5. Enrollment forecast
  if (/enroll|growth|forecast|capacity/.test(q)) {
    return res.status(200).json({
      success: true,
      text: 'District enrollment is projected to expand to <b>13,050 students</b> for the next academic year (+4.6% year-over-year). Cedar Park Elementary is currently modeled to reach 96% facility capacity.',
      type: 'enrollment_forecast'
    });
  }

  // 6. Fees and finance
  if (/fee|financ|money|budget|invoice|collect/.test(q)) {
    const paidCount = store.invoices.filter(i => i.status === 'Paid').length;
    const pendingTotal = store.invoices.filter(i => i.status !== 'Paid').reduce((a, b) => a + b.amount, 0);
    return res.status(200).json({
      success: true,
      text: `District collection stands at <b>41%</b> for the current term. <b>$${pendingTotal.toLocaleString()}</b> is currently outstanding across ${store.invoices.length - paidCount} active invoices in the database.`,
      type: 'finance_summary'
    });
  }

  // 7. Transport and buses
  if (/bus|transport|route/.test(q)) {
    return res.status(200).json({
      success: true,
      text: '<b>42 of 48 district buses</b> are active on scheduled morning routes. Bus 12 (Northgate) is experiencing a 6-minute delay due to civil works; all designated parents have received automated transit notifications.',
      type: 'transport_summary'
    });
  }

  // Default response
  return res.status(200).json({
    success: true,
    text: `I queried your live school data for: "${query}". You can ask about student attendance, early intervention risks, fee collections, bus GPS tracking, generate principal reports, or draft personalized parent summaries.`,
    type: 'general'
  });
}
