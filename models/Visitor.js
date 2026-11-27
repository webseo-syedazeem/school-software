import mongoose from 'mongoose';

const VisitorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  purpose: { type: String, required: true },
  time: { type: String, default: () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
  badgeCode: { type: String, default: () => 'V-' + Math.floor(1000 + Math.random() * 9000) },
  status: { type: String, default: 'checked_in' }
}, { timestamps: true });

export default mongoose.models.Visitor || mongoose.model('Visitor', VisitorSchema);
