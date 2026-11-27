import mongoose from 'mongoose';

const EmergencyAlertSchema = new mongoose.Schema({
  kind: { type: String, required: true },
  audience: { type: String, required: true },
  recipients: { type: Number, required: true },
  channels: {
    push: Number,
    sms: Number,
    email: Number,
    pa: Number
  },
  status: { type: String, enum: ['broadcast', 'cleared'], default: 'broadcast' },
  broadcastAt: { type: Date, default: Date.now },
  clearedAt: { type: Date }
}, { timestamps: true });

export default mongoose.models.EmergencyAlert || mongoose.model('EmergencyAlert', EmergencyAlertSchema);
