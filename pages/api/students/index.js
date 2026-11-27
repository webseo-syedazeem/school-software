import { connectToDatabase, getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';
import Student from '../../../models/Student';

export default async function handler(req, res) {
  const { method } = req;
  const { isConnected } = await connectToDatabase();
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    const { q = '', grade = 'all', sort = 'risk', dir = '-1' } = req.query;

    if (isConnected) {
      try {
        let filter = {};
        if (q) {
          filter.$or = [
            { name: { $regex: q, $options: 'i' } },
            { studentId: { $regex: q, $options: 'i' } }
          ];
        }
        if (grade === 'hs') filter.grade = { $gte: 9 };
        else if (grade === 'ms') filter.grade = { $gte: 6, $lte: 8 };
        else if (grade === 'el') filter.grade = { $lte: 5 };

        const sortDir = parseInt(dir, 10) || -1;
        const students = await Student.find(filter).sort({ [sort]: sortDir }).lean();

        if (students.length > 0) {
          return res.status(200).json({ success: true, data: students, source: 'mongodb' });
        }
      } catch (e) {
        console.error('Mongo query failed, falling back:', e.message);
      }
    }

    // Fallback store
    let list = [...store.students];
    const qLower = q.toLowerCase();
    if (qLower) {
      list = list.filter(s => (s.name + ' ' + s.studentId).toLowerCase().includes(qLower));
    }
    if (grade === 'hs') list = list.filter(s => s.grade >= 9);
    else if (grade === 'ms') list = list.filter(s => s.grade >= 6 && s.grade <= 8);
    else if (grade === 'el') list = list.filter(s => s.grade <= 5);

    const sortDir = parseInt(dir, 10) || -1;
    list.sort((a, b) => ((a[sort] > b[sort]) ? 1 : -1) * sortDir);

    return res.status(200).json({ success: true, data: list, source: 'memory' });
  }

  if (method === 'POST') {
    const studentData = body;
    if (!studentData.studentId) {
      studentData.studentId = 'S-' + Math.floor(24000 + Math.random() * 1000);
    }

    if (isConnected) {
      try {
        const created = await Student.create(studentData);
        store.students.unshift(created.toObject());
        return res.status(201).json({ success: true, data: created });
      } catch (e) {
        console.error('Mongo create failed:', e.message);
      }
    }

    store.students.unshift(studentData);
    return res.status(201).json({ success: true, data: studentData });
  }

  if (method === 'PUT') {
    const { studentId, ...updates } = body;
    if (isConnected) {
      try {
        const updated = await Student.findOneAndUpdate({ studentId }, updates, { new: true });
        return res.status(200).json({ success: true, data: updated });
      } catch (e) {
        console.error('Mongo update failed:', e.message);
      }
    }

    const idx = store.students.findIndex(s => s.studentId === studentId);
    if (idx !== -1) {
      store.students[idx] = { ...store.students[idx], ...updates };
      return res.status(200).json({ success: true, data: store.students[idx] });
    }

    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  res.setHeader('Allow', ['GET', 'POST', 'PUT']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
