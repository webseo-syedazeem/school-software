import { connectToDatabase, getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';
import NurseVisit from '../../../models/NurseVisit';

export default async function handler(req, res) {
  const { method } = req;
  const { isConnected } = await connectToDatabase();
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    if (isConnected) {
      try {
        const logs = await NurseVisit.find().sort({ createdAt: -1 }).lean();
        if (logs.length > 0) return res.status(200).json({ success: true, data: logs });
      } catch (e) {
        console.error('Mongo nurse fetch error:', e.message);
      }
    }
    return res.status(200).json({ success: true, data: store.nurseLogs });
  }

  if (method === 'POST') {
    const { student, reason, outcome, time } = body;
    const newEntry = {
      id: Date.now(),
      student: student || 'Unknown Student',
      reason: reason || 'Checkup',
      time: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      outcome: outcome || 'Treated'
    };

    if (isConnected) {
      try {
        const created = await NurseVisit.create(newEntry);
        store.nurseLogs.unshift(created.toObject());
        return res.status(201).json({ success: true, data: created });
      } catch (e) {
        console.error('Mongo nurse create error:', e.message);
      }
    }

    store.nurseLogs.unshift(newEntry);
    store.activities.unshift({
      text: `Nurse visit logged: ${newEntry.student} (${newEntry.reason})`,
      category: 'Health',
      icon: 'pulse',
      tone: 'ro',
      time: 'just now'
    });

    return res.status(201).json({ success: true, data: newEntry });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
