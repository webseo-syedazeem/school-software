// Removes the sample records that the old `npm run seed` script inserted (14 students, 15 applicants,
// 6 invoices, 8 books, 3 nurse visits). Only documents that EXACTLY match those sample names are removed;
// anything you created yourself is left untouched. A JSON backup of every removed document is written first.
//
// Usage:  node scripts/remove-demo-data.js            (dry run: shows what would be removed)
//         node scripts/remove-demo-data.js --apply    (backs up, then removes)
const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');

function loadEnv() {
  const f = path.join(__dirname, '..', '.env.local');
  if (!process.env.MONGODB_URI && fs.existsSync(f)) {
    fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach(l => { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); });
  }
}

const SAMPLE = {
  students: { field: 'studentId', values: ['S-24018', 'S-24102', 'S-23877', 'S-23415', 'S-24230', 'S-22990', 'S-24511', 'S-23760', 'S-24350', 'S-23101', 'S-24609', 'S-23644', 'S-24077', 'S-23288'] },
  admissions: { field: 'name', values: ['Zoe Martinez', 'Aaron Patel', 'Chloe Anderson', 'Mateo Silva', 'Harper Lewis', 'Elijah Wright', 'Nora Hassan', 'Caleb Foster', 'Maya Thompson', 'Owen Clark', 'Ivy Nguyen', 'Leo Kowalski', 'Ruby Adams', 'Jonah Rivera', 'Alice Murphy', 'Sienna Cruz', 'Theo Baker', 'Mia Okafor', 'Liam Dubois'] },
  invoices: { field: 'invoiceNo', values: ['INV-3021', 'INV-3022', 'INV-3023', 'INV-3024', 'INV-3025', 'INV-3026'] },
  books: { field: 'isbn', values: ['9780061120084', '9780544336261', '978054336261', '9780553380163', '9781481409858', '9780064400558', '9780062363602', '9780547928227', '9780375869020'] },
  nursevisits: { field: 'student', values: ['Olivia Bennett', 'Marcus Johnson', 'Lily Chen', 'Noah Williams', 'Sofia Ramirez', 'Jamal Carter'] },
  visitors: { field: 'name', values: ['Jordan Ellis'] }
};

(async () => {
  loadEnv();
  if (!process.env.MONGODB_URI) { console.error('MONGODB_URI is not set.'); process.exit(1); }
  const apply = process.argv.includes('--apply');
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db();
  const backup = {};
  let total = 0;
  for (const [col, { field, values }] of Object.entries(SAMPLE)) {
    const docs = await db.collection(col).find({ [field]: { $in: values } }).toArray();
    backup[col] = docs;
    total += docs.length;
    console.log(`${col.padEnd(12)} ${docs.length} sample document(s)`);
  }
  if (!apply) { console.log(`\nDry run: ${total} document(s) would be removed. Re-run with --apply to remove them.`); await client.close(); return; }
  const out = path.join(__dirname, '..', `demo-data-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(out, JSON.stringify(backup, null, 2));
  console.log(`\nBackup written: ${out}`);
  for (const [col, docs] of Object.entries(backup)) {
    if (!docs.length) continue;
    const r = await db.collection(col).deleteMany({ _id: { $in: docs.map(d => d._id) } });
    console.log(`${col.padEnd(12)} removed ${r.deletedCount}`);
  }
  await client.close();
})().catch(e => { console.error('Failed:', e.message); process.exit(1); });
