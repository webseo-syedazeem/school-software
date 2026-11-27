import { getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';

export default async function handler(req, res) {
  const { method } = req;
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    return res.status(200).json({ success: true, data: store.gradebook });
  }

  if (method === 'POST') {
    const { action, studentIndex, scoreIndex, score, locked, status } = body;

    if (action === 'updateScore') {
      if (store.gradebook.students[studentIndex]) {
        store.gradebook.students[studentIndex].scores[scoreIndex] = Number(score);
      }
    } else if (action === 'toggleLock') {
      store.gradebook.locked = Boolean(locked);
      store.gradebook.status = locked ? 'Locked' : 'Draft';
    } else if (action === 'approve') {
      store.gradebook.status = 'Approved';
      store.activities.unshift({
        text: 'Grade 10 Algebra II grades approved by Head of Department',
        category: 'Gradebook',
        icon: 'check',
        tone: 'gr',
        time: 'just now'
      });
    }

    return res.status(200).json({ success: true, data: store.gradebook });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
