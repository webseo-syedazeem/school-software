import mongoose from 'mongoose';

const InvoiceSchema = new mongoose.Schema({
  family: { type: String, required: true },
  invoiceNo: { type: String, required: true, unique: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['Paid', 'Pending', 'Overdue'], default: 'Pending' },
  badgeCls: { type: String, default: 'md' },
  dueDate: { type: Date, default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) }
}, { timestamps: true });

export default mongoose.models.Invoice || mongoose.model('Invoice', InvoiceSchema);
