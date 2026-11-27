const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb+srv://webseocompk1_db_user:uhIrcrpwpePq69DD@cluster0.0thmmgq.mongodb.net/edunova_erp?retryWrites=true&w=majority';

const INITIAL_STUDENTS = [
  { name: 'Amelia Hart', studentId: 'S-24018', grade: 10, campus: 'Lakeview High', att: 82.4, gpa: 2.10, d: -0.60, risk: 88, guardian: 'Daniel Hart' },
  { name: 'Marcus Johnson', studentId: 'S-24102', grade: 9, campus: 'Lakeview High', att: 84.1, gpa: 2.35, d: -0.42, risk: 81, guardian: 'Tanya Johnson' },
  { name: 'Sofia Ramirez', studentId: 'S-23877', grade: 7, campus: 'Maple Grove Middle', att: 83.2, gpa: 2.60, d: -0.31, risk: 74, guardian: 'Elena Ramirez' },
  { name: 'Ethan Brooks', studentId: 'S-23415', grade: 11, campus: 'Lakeview High', att: 91.7, gpa: 3.40, d: 0.12, risk: 22, guardian: 'Karen Brooks' },
  { name: 'Priya Nair', studentId: 'S-24230', grade: 8, campus: 'Maple Grove Middle', att: 96.3, gpa: 3.85, d: 0.20, risk: 8, guardian: 'Anil Nair' },
  { name: 'Noah Williams', studentId: 'S-22990', grade: 12, campus: 'Riverside Prep', att: 79.8, gpa: 2.05, d: -0.55, risk: 91, guardian: 'Grace Williams' },
  { name: 'Lily Chen', studentId: 'S-24511', grade: 4, campus: 'Cedar Park Elementary', att: 97.2, gpa: 3.70, d: 0.05, risk: 6, guardian: 'Wei Chen' },
  { name: 'Jamal Carter', studentId: 'S-23760', grade: 9, campus: 'Lakeview High', att: 84.9, gpa: 2.48, d: -0.28, risk: 69, guardian: 'Monique Carter' },
  { name: 'Olivia Bennett', studentId: 'S-24350', grade: 6, campus: 'Maple Grove Middle', att: 93.5, gpa: 3.15, d: -0.08, risk: 31, guardian: 'Rachel Bennett' },
  { name: 'Lucas Meyer', studentId: 'S-23101', grade: 11, campus: 'Riverside Prep', att: 88.0, gpa: 2.90, d: -0.22, risk: 47, guardian: 'Paul Meyer' },
  { name: 'Hannah Kim', studentId: 'S-24609', grade: 3, campus: 'Cedar Park Elementary', att: 98.1, gpa: 3.92, d: 0.10, risk: 4, guardian: 'Soo Kim' },
  { name: 'Diego Alvarez', studentId: 'S-23644', grade: 10, campus: 'Lakeview High', att: 85.6, gpa: 2.72, d: -0.15, risk: 58, guardian: 'Marta Alvarez' },
  { name: 'Grace Taylor', studentId: 'S-24077', grade: 5, campus: 'Cedar Park Elementary', att: 90.2, gpa: 3.30, d: 0.00, risk: 24, guardian: 'James Taylor' },
  { name: 'Isaiah Moore', studentId: 'S-23288', grade: 12, campus: 'Riverside Prep', att: 83.7, gpa: 2.44, d: -0.47, risk: 77, guardian: 'Denise Moore' }
];

const INITIAL_ADMISSIONS = [
  { id: 0, name: 'Zoe Martinez', grade: 6, score: 88, stage: 0 },
  { id: 1, name: 'Aaron Patel', grade: 9, score: 76, stage: 0 },
  { id: 2, name: 'Chloe Anderson', grade: 3, score: 91, stage: 0 },
  { id: 3, name: 'Mateo Silva', grade: 10, score: 69, stage: 1 },
  { id: 4, name: 'Harper Lewis', grade: 7, score: 84, stage: 1 },
  { id: 5, name: 'Elijah Wright', grade: 5, score: 79, stage: 2 },
  { id: 6, name: 'Nora Hassan', grade: 8, score: 93, stage: 2 },
  { id: 7, name: 'Caleb Foster', grade: 11, score: 72, stage: 3 },
  { id: 8, name: 'Maya Thompson', grade: 4, score: 95, stage: 3 },
  { id: 9, name: 'Owen Clark', grade: 9, score: 81, stage: 4 },
  { id: 10, name: 'Ivy Nguyen', grade: 12, score: 90, stage: 4 },
  { id: 11, name: 'Leo Kowalski', grade: 2, score: 87, stage: 5 },
  { id: 12, name: 'Ruby Adams', grade: 6, score: 94, stage: 6 },
  { id: 13, name: 'Jonah Rivera', grade: 7, score: 85, stage: 6 },
  { id: 14, name: 'Alice Murphy', grade: 10, score: 66, stage: 7 }
];

const INITIAL_INVOICES = [
  { family: 'Hart family', invoiceNo: 'INV-3021', amount: 2480, status: 'Paid', badgeCls: 'lo' },
  { family: 'Johnson family', invoiceNo: 'INV-3022', amount: 1860, status: 'Pending', badgeCls: 'md' },
  { family: 'Ramirez family', invoiceNo: 'INV-3023', amount: 2480, status: 'Overdue', badgeCls: 'hi' },
  { family: 'Nair family', invoiceNo: 'INV-3024', amount: 3100, status: 'Paid', badgeCls: 'lo' },
  { family: 'Williams family', invoiceNo: 'INV-3025', amount: 1240, status: 'Overdue', badgeCls: 'hi' },
  { family: 'Chen family', invoiceNo: 'INV-3026', amount: 2480, status: 'Pending', badgeCls: 'md' }
];

const INITIAL_NURSE_LOGS = [
  { student: 'Olivia Bennett', reason: 'Headache', time: '10:12 AM', outcome: 'Rested 15 min' },
  { student: 'Marcus Johnson', reason: 'Sports injury (ankle)', time: '09:40 AM', outcome: 'Ice, parent called' },
  { student: 'Lily Chen', reason: 'Inhaler dose', time: '08:55 AM', outcome: 'Logged' }
];

const INITIAL_BOOKS = [
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '9780061120084', available: true },
  { title: 'The Giver', author: 'Lois Lowry', isbn: '9780544336261', available: false },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', isbn: '9780553380163', available: true },
  { title: 'Hatchet', author: 'Gary Paulsen', isbn: '9781481409858', available: true },
  { title: "Charlotte's Web", author: 'E. B. White', isbn: '9780064400558', available: false },
  { title: 'Hidden Figures', author: 'Margot Lee Shetterly', isbn: '9780062363602', available: true },
  { title: 'The Hobbit', author: 'J. R. R. Tolkien', isbn: '9780547928227', available: true },
  { title: 'Wonder', author: 'R. J. Palacio', isbn: '9780375869020', available: false }
];

async function seed() {
  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(uri);
  console.log('Connected!');

  const Student = mongoose.models.Student || mongoose.model('Student', new mongoose.Schema({}, { strict: false }));
  const Admission = mongoose.models.Admission || mongoose.model('Admission', new mongoose.Schema({}, { strict: false }));
  const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', new mongoose.Schema({}, { strict: false }));
  const NurseVisit = mongoose.models.NurseVisit || mongoose.model('NurseVisit', new mongoose.Schema({}, { strict: false }));
  const Book = mongoose.models.Book || mongoose.model('Book', new mongoose.Schema({}, { strict: false }));

  console.log('Seeding students...');
  for (const s of INITIAL_STUDENTS) {
    await Student.updateOne({ studentId: s.studentId }, { $set: s }, { upsert: true });
  }

  console.log('Seeding admissions...');
  for (const a of INITIAL_ADMISSIONS) {
    await Admission.updateOne({ name: a.name }, { $set: a }, { upsert: true });
  }

  console.log('Seeding invoices...');
  for (const inv of INITIAL_INVOICES) {
    await Invoice.updateOne({ invoiceNo: inv.invoiceNo }, { $set: inv }, { upsert: true });
  }

  console.log('Seeding nurse logs...');
  for (const n of INITIAL_NURSE_LOGS) {
    await NurseVisit.updateOne({ student: n.student, reason: n.reason }, { $set: n }, { upsert: true });
  }

  console.log('Seeding library books...');
  for (const b of INITIAL_BOOKS) {
    await Book.updateOne({ isbn: b.isbn }, { $set: b }, { upsert: true });
  }

  console.log('🎉 MongoDB Atlas Seeding Complete!');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seeding error:', err);
  process.exit(1);
});
