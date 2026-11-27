import mongoose from 'mongoose';

const NurseVisitSchema = new mongoose.Schema({
  student: { type: String, required: true },
  reason: { type: String, required: true },
  time: { type: String, default: () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
  outcome: { type: String, required: true }
}, { timestamps: true });

export default mongoose.models.NurseVisit || mongoose.model('NurseVisit', NurseVisitSchema);
