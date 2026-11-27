import mongoose from 'mongoose';

const AdmissionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  grade: { type: Number, required: true },
  score: { type: Number, default: 75 },
  stage: { type: Number, default: 0 }, // 0: Applied, 1: Screening, 2: Interview, 3: Entrance test, 4: Committee, 5: Offer sent, 6: Enrolled, 7: Waitlist
  campus: { type: String, default: 'Lakeview High' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  notes: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.models.Admission || mongoose.model('Admission', AdmissionSchema);
