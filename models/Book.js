import mongoose from 'mongoose';

const BookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, required: true },
  isbn: { type: String, required: true },
  available: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.models.Book || mongoose.model('Book', BookSchema);
