import mongoose from 'mongoose';

const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  studentId: { type: String, required: true, unique: true, index: true },
  grade: { type: Number, required: true },
  campus: { type: String, required: true },
  att: { type: Number, required: true, default: 90 },
  gpa: { type: Number, required: true, default: 3.0 },
  d: { type: Number, default: 0 },
  risk: { type: Number, default: 20 },
  guardian: { type: String, default: '' },
  phone: { type: String, default: '' },
  transport: { type: String, default: '' },
  language: { type: String, default: 'English' },
  disciplineNotes: { type: String, default: 'None' },
  medicalAlerts: { type: [String], default: [] },
  timeline: {
    type: [{
      title: String,
      date: String,
      tone: String,
      icon: String
    }],
    default: [
      { title: 'Enrolled at Campus', date: 'Aug 2022', tone: 'bl', icon: 'users' },
      { title: 'Honor roll, Semester 1', date: 'Jan 2023', tone: 'gr', icon: 'trophy' },
      { title: 'Extracurricular Club', date: 'Sep 2023', tone: 'vi', icon: 'target' }
    ]
  },
  documents: {
    type: [{
      name: String,
      status: String
    }],
    default: [
      { name: 'Birth certificate.pdf', status: 'secure' },
      { name: 'Previous school record.pdf', status: 'secure' },
      { name: 'Immunization form.pdf', status: 'secure' },
      { name: 'Enrollment agreement (signed).pdf', status: 'signed' }
    ]
  }
}, { timestamps: true });

export default mongoose.models.Student || mongoose.model('Student', StudentSchema);
