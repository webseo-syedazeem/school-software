import { connectToDatabase, getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';
import Visitor from '../../../models/Visitor';

export default async function handler(req, res) {
  const { method } = req;
  const { isConnected } = await connectToDatabase();
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    return res.status(200).json({ success: true, data: store.visitors });
  }

  if (method === 'POST') {
    const { action, name, purpose, person } = body;

    if (action === 'checkin') {
      const visitor = {
        id: Date.now(),
        name: name || 'Visitor',
        purpose: purpose || 'General Visit',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        badgeCode: 'V-' + Math.floor(1000 + Math.random() * 9000),
        status: 'checked_in'
      };

      if (isConnected) {
        try {
          const created = await Visitor.create(visitor);
          store.visitors.unshift(created.toObject());
          return res.status(201).json({ success: true, data: created });
        } catch (e) {
          console.error('Mongo visitor error:', e.message);
        }
      }

      store.visitors.unshift(visitor);
      store.activities.unshift({
        text: `Visitor checked in: ${visitor.name} (${visitor.purpose})`,
        category: 'Safety',
        icon: 'shield',
        tone: 'vi',
        time: 'just now'
      });
      return res.status(201).json({ success: true, data: visitor });
    }

    if (action === 'verifyPickup') {
      const auth = ['Daniel Hart', 'Linda Hart', 'Grandma Ruth Hart'];
      const isAuthorized = auth.some(a => a.toLowerCase() === (person || '').trim().toLowerCase());
      return res.status(200).json({
        success: true,
        authorized: isAuthorized,
        person,
        message: isAuthorized
          ? 'Authorized: Identity verified against guardian authorized list. Safe to release student.'
          : 'Security Warning: Person not on authorized list. Require phone confirmation from primary guardian before release.'
      });
    }

    return res.status(400).json({ success: false, message: 'Invalid action' });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
