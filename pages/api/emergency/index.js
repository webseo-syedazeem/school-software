import { connectToDatabase, getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';
import EmergencyAlert from '../../../models/EmergencyAlert';

export default async function handler(req, res) {
  const { method } = req;
  const { isConnected } = await connectToDatabase();
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    return res.status(200).json({ success: true, data: store.emergencies });
  }

  if (method === 'POST') {
    const { kind = 'Lockdown', audience = 'Entire community', recipients = 24822 } = body;
    const alert = {
      id: Date.now(),
      kind,
      audience,
      recipients: Number(recipients),
      channels: {
        push: Math.round(recipients * 0.99),
        sms: Math.round(recipients * 0.96),
        email: Math.round(recipients * 0.93),
        pa: Number(recipients)
      },
      status: 'broadcast',
      broadcastAt: new Date().toISOString()
    };

    if (isConnected) {
      try {
        const created = await EmergencyAlert.create(alert);
        store.emergencies.unshift(created.toObject());
      } catch (e) {
        console.error('Mongo emergency error:', e.message);
      }
    }

    store.emergencies.unshift(alert);
    store.activities.unshift({
      text: `EMERGENCY ALERT: ${kind} broadcast to ${audience} (${recipients.toLocaleString()} recipients)`,
      category: 'Emergency',
      icon: 'alert',
      tone: 'ro',
      time: 'just now'
    });

    return res.status(201).json({
      success: true,
      message: `${kind} alert broadcast to ${recipients.toLocaleString()} recipients across Push, SMS, Email and Campus PA systems.`,
      data: alert
    });
  }

  if (method === 'PUT') {
    const latest = store.emergencies[0];
    if (latest) {
      latest.status = 'cleared';
      latest.clearedAt = new Date().toISOString();
    }

    store.activities.unshift({
      text: 'ALL-CLEAR: Emergency condition cleared. District returned to normal status.',
      category: 'Emergency',
      icon: 'shield',
      tone: 'gr',
      time: 'just now'
    });

    return res.status(200).json({
      success: true,
      message: 'All-clear notice transmitted to all previously notified recipients.'
    });
  }

  res.setHeader('Allow', ['GET', 'POST', 'PUT']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
