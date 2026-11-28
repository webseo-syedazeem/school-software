// Institution settings (single document): name, administrator, currency, feature toggles,
// permission matrix, integration registry, webhooks, workflow thresholds.
import { getSettings, saveSettings, logActivity } from '../../lib/db';
import { withAuth, readBody } from '../../lib/auth';

const ALLOWED = ['institution', 'admin', 'features', 'permissions', 'security', 'connectors', 'webhooks', 'workflow', 'timetable', 'successWeights'];

function clean(v, depth = 0) {
  if (depth > 6) return undefined;
  if (typeof v === 'string') return v.slice(0, 2000).trim();
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 500).map(x => clean(x, depth + 1)).filter(x => x !== undefined);
  if (typeof v === 'object') {
    const o = {};
    Object.entries(v).forEach(([k, x]) => { if (!k.startsWith('$') && !k.includes('.') && k !== '__proto__') { const c = clean(x, depth + 1); if (c !== undefined) o[k] = c; } });
    return o;
  }
  return undefined;
}

async function handler(req, res) {
  if (req.method === 'GET') return res.json({ success: true, data: await getSettings() });
  if (req.method === 'PUT') {
    const body = clean(readBody(req)) || {};
    const patch = {};
    Object.keys(body).forEach(k => { if (ALLOWED.includes(k)) patch[k] = body[k]; });
    const saved = await saveSettings(patch);
    await logActivity({ text: `Settings updated: ${Object.keys(patch).join(', ') || 'none'}`, module: 27, icon: 'lock', tone: 'vi', event: 'settings.updated' });
    return res.json({ success: true, data: saved });
  }
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
export default withAuth(handler);
