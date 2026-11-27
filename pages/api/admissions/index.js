import { connectToDatabase, getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';
import Admission from '../../../models/Admission';

export default async function handler(req, res) {
  const { method } = req;
  const { isConnected } = await connectToDatabase();
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    if (isConnected) {
      try {
        const admissions = await Admission.find().sort({ createdAt: -1 }).lean();
        if (admissions.length > 0) {
          return res.status(200).json({ success: true, data: admissions, source: 'mongodb' });
        }
      } catch (e) {
        console.error('Mongo admissions query failed:', e.message);
      }
    }

    return res.status(200).json({ success: true, data: store.admissions, source: 'memory' });
  }

  if (method === 'POST') {
    const { name, grade, score = 75, stage = 0 } = body;
    const newApplicant = {
      id: Date.now(),
      name: name || 'New Applicant',
      grade: Number(grade) || 6,
      score: Number(score) || Math.floor(65 + Math.random() * 30),
      stage: Number(stage) || 0
    };

    if (isConnected) {
      try {
        const created = await Admission.create(newApplicant);
        store.admissions.push(created.toObject());
        return res.status(201).json({ success: true, data: created });
      } catch (e) {
        console.error('Mongo admission create error:', e.message);
      }
    }

    store.admissions.push(newApplicant);
    return res.status(201).json({ success: true, data: newApplicant });
  }

  if (method === 'PATCH') {
    const { id, stage, notes } = body;

    if (isConnected) {
      try {
        const updated = await Admission.findOneAndUpdate(
          { $or: [{ _id: id }, { id: id }] },
          { stage, ...(notes ? { notes } : {}) },
          { new: true }
        );
        if (updated) return res.status(200).json({ success: true, data: updated });
      } catch (e) {
        console.error('Mongo admission update error:', e.message);
      }
    }

    const app = store.admissions.find(a => a.id == id);
    if (app) {
      app.stage = Number(stage);
      if (notes) app.notes = notes;
      return res.status(200).json({ success: true, data: app });
    }

    return res.status(404).json({ success: false, message: 'Applicant not found' });
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
