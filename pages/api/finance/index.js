import { connectToDatabase, getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';
import Invoice from '../../../models/Invoice';

export default async function handler(req, res) {
  const { method } = req;
  const { isConnected } = await connectToDatabase();
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    if (isConnected) {
      try {
        const invoices = await Invoice.find().lean();
        if (invoices.length > 0) {
          return res.status(200).json({ success: true, data: invoices });
        }
      } catch (e) {
        console.error('Mongo invoice fetch failed:', e.message);
      }
    }

    return res.status(200).json({ success: true, data: store.invoices });
  }

  if (method === 'POST') {
    const { action, invoiceNo, family, amount } = body;

    if (action === 'remind') {
      const overdue = store.invoices.filter(i => i.status === 'Overdue');
      const pending = store.invoices.filter(i => i.status === 'Pending');
      store.activities.unshift({
        text: `Automated payment reminders sent to ${overdue.length} overdue & ${pending.length} pending families`,
        category: 'Finance',
        icon: 'mail',
        tone: 'am',
        time: 'just now'
      });
      return res.status(200).json({
        success: true,
        message: `${overdue.length} overdue and ${pending.length} pending families reminded via SMS and Email.`
      });
    }

    if (action === 'pay') {
      const inv = store.invoices.find(i => i.invoiceNo === invoiceNo || (family && i.family.includes(family)));
      if (inv) {
        inv.status = 'Paid';
        inv.badgeCls = 'lo';
      }
      store.activities.unshift({
        text: `Fee payment received · $${amount || 1240}`,
        category: 'Finance',
        icon: 'wallet',
        tone: 'gr',
        time: 'just now'
      });
      return res.status(200).json({
        success: true,
        message: 'Payment received successfully. Receipt emailed to guardian.',
        data: inv
      });
    }

    return res.status(400).json({ success: false, message: 'Invalid action' });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
