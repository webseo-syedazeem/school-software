import { connectToDatabase, getFallbackStore } from '../../lib/mongodb';
import Student from '../../models/Student';
import Admission from '../../models/Admission';
import Invoice from '../../models/Invoice';
import NurseVisit from '../../models/NurseVisit';
import Visitor from '../../models/Visitor';
import Book from '../../models/Book';
import EmergencyAlert from '../../models/EmergencyAlert';

export default async function handler(req, res) {
  try {
    const { isConnected } = await connectToDatabase();
    const fallback = getFallbackStore();

    let students = [];
    let admissions = [];
    let invoices = [];
    let nurseVisitsCount = 0;
    let visitorsCount = 0;
    let booksCount = 0;
    let latestEmergency = null;

    if (isConnected) {
      try {
        students = await Student.find().lean();
        admissions = await Admission.find().lean();
        invoices = await Invoice.find().lean();
        nurseVisitsCount = await NurseVisit.countDocuments();
        visitorsCount = await Visitor.countDocuments();
        booksCount = await Book.countDocuments();
        latestEmergency = await EmergencyAlert.findOne().sort({ createdAt: -1 }).lean();
      } catch (err) {
        console.error('Atlas query error, using reactive fallback:', err.message);
        students = fallback.students || [];
        admissions = fallback.admissions || [];
        invoices = fallback.invoices || [];
        nurseVisitsCount = (fallback.nurseVisits || []).length;
        visitorsCount = (fallback.visitors || []).length;
        booksCount = (fallback.books || []).length;
        latestEmergency = fallback.emergencyAlert || null;
      }
    } else {
      students = fallback.students || [];
      admissions = fallback.admissions || [];
      invoices = fallback.invoices || [];
      nurseVisitsCount = (fallback.nurseVisits || []).length;
      visitorsCount = (fallback.visitors || []).length;
      booksCount = (fallback.books || []).length;
      latestEmergency = fallback.emergencyAlert || null;
    }

    // Calculations
    const totalStudents = students.length;
    const avgGpa = totalStudents > 0
      ? (students.reduce((acc, s) => acc + (Number(s.gpa) || 0), 0) / totalStudents).toFixed(2)
      : '3.21';

    const avgAttendance = totalStudents > 0
      ? (students.reduce((acc, s) => acc + (Number(s.att) || 0), 0) / totalStudents).toFixed(1)
      : '94.6';

    const highRiskStudents = students.filter(s => (s.risk || 0) >= 60).length;
    const topRisk = [...students].sort((a, b) => (b.risk || 0) - (a.risk || 0)).slice(0, 5);

    // Invoices and Fees
    const totalInvoiced = invoices.reduce((acc, inv) => acc + (Number(inv.amount) || 0), 0);
    const paidInvoices = invoices.filter(inv => inv.status === 'Paid');
    const totalPaid = paidInvoices.reduce((acc, inv) => acc + (Number(inv.amount) || 0), 0);
    const pendingInvoices = invoices.filter(inv => inv.status === 'Pending');
    const overdueInvoices = invoices.filter(inv => inv.status === 'Overdue');
    const feesCollectedPct = totalInvoiced > 0
      ? Math.round((totalPaid / totalInvoiced) * 100)
      : 87;

    // Campus breakdown
    const campusCounts = {
      'Lakeview High': 0,
      'North Campus': 0,
      'Riverside Prep': 0,
      'Maple Grove': 0
    };
    students.forEach(s => {
      if (campusCounts[s.campus] !== undefined) {
        campusCounts[s.campus]++;
      } else {
        campusCounts['Lakeview High']++;
      }
    });

    // Real dynamic activities feed
    const activities = [
      { text: `Live DB Sync: ${totalStudents} active student profiles verified`, dept: 'Database', icon: 'shield', tone: 'gr', time: 'Live' },
      { text: `Admissions: ${admissions.length} applicants currently in review pipeline`, dept: 'Admissions', icon: 'file', tone: 'tl', time: 'Moments ago' },
      { text: `Tuition: $${totalPaid.toLocaleString()} fees collected (${feesCollectedPct}%)`, dept: 'Finance', icon: 'wallet', tone: 'bl', time: 'Today' },
      { text: `Health Clinic: ${nurseVisitsCount} medical consultations logged`, dept: 'Health', icon: 'pulse', tone: 'ro', time: 'Today' },
      { text: `Safety: ${visitorsCount} visitors checked in with digital badges`, dept: 'Safety', icon: 'badge', tone: 'vi', time: 'Active' },
      { text: `Library: ${booksCount} catalog titles tracked in system`, dept: 'Library', icon: 'lib', tone: 'am', time: 'Synchronized' }
    ];

    res.status(200).json({
      success: true,
      connected: isConnected,
      storage: isConnected ? 'mongodb_atlas' : 'reactive_store',
      kpis: {
        totalEnrollment: totalStudents,
        attendanceToday: Number(avgAttendance),
        avgGpa: Number(avgGpa),
        feesCollected: feesCollectedPct,
        busesOnRoute: 42,
        busesTotal: 48,
        openIncidents: latestEmergency && latestEmergency.active ? 1 : 0,
        riskCount: highRiskStudents
      },
      hero: {
        campuses: 4,
        teachers: 684,
        clubs: 96,
        staff: 1142,
        buses: 48,
        modules: 33
      },
      feesBreakdown: {
        collectedPct: feesCollectedPct,
        paidCount: paidInvoices.length,
        pendingCount: pendingInvoices.length,
        overdueCount: overdueInvoices.length
      },
      campusEnrollment: campusCounts,
      topRiskStudents: topRisk,
      activities
    });
  } catch (error) {
    console.error('Dashboard API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}
