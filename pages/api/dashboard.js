// Aggregated, real-time metrics for the Command Center and other overview pages.
import { buildDashboard } from '../../lib/analytics';
import { withAuth } from '../../lib/auth';

export default withAuth(async (req, res) => {
  const data = await buildDashboard(String(req.query.campus || ''), /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.today || '')) ? String(req.query.today) : undefined);
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ success: true, ...data });
});
