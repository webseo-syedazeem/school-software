import { connectToDatabase, getFallbackStore } from '../../lib/mongodb';
import Student from '../../models/Student';
import Admission from '../../models/Admission';
import Invoice from '../../models/Invoice';

export default async function handler(req, res) {
  try {
    const { isConnected } = await connectToDatabase();
    const store = getFallbackStore();

    let studentCount = store.students.length;
    let admissionCount = store.admissions.length;
    let invoiceCount = store.invoices.length;

    if (isConnected) {
      studentCount = await Student.countDocuments();
      admissionCount = await Admission.countDocuments();
      invoiceCount = await Invoice.countDocuments();
    }

    res.status(200).json({
      success: true,
      mode: isConnected ? 'mongodb_atlas' : 'live_persistent_memory',
      connected: isConnected,
      counts: {
        students: studentCount,
        admissions: admissionCount,
        invoices: invoiceCount,
        books: store.books.length,
        nurseVisits: store.nurseLogs.length,
        visitors: store.visitors.length
      },
      message: isConnected
        ? 'Connected to MongoDB Atlas in production mode.'
        : 'Running in live reactive mode. When MONGODB_URI is provided, data automatically syncs with MongoDB Atlas.'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}
