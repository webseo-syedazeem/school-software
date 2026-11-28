// Minimal administrator sign-in. Enabled when ADMIN_PASSWORD is set in the environment.
// Session = signed, HttpOnly cookie (HMAC-SHA256), valid for 12 hours.
import { createHmac, createHash, timingSafeEqual } from 'crypto';

const COOKIE = 'edu_session';
const TTL = 12 * 60 * 60 * 1000;

export const authEnabled = () => !!(process.env.ADMIN_PASSWORD || '').trim();
const secret = () => process.env.AUTH_SECRET || createHash('sha256').update('edunova:' + (process.env.ADMIN_PASSWORD || '')).digest('hex');
const sign = v => createHmac('sha256', secret()).update(v).digest('hex');

const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

export function checkPassword(pw) {
  return authEnabled() && safeEq(createHash('sha256').update(String(pw || '')).digest('hex'), createHash('sha256').update(process.env.ADMIN_PASSWORD.trim()).digest('hex'));
}

function readCookie(req) {
  const raw = req.headers.cookie || '';
  const m = raw.split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='));
  return m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : '';
}

export function isAuthed(req) {
  if (!authEnabled()) return true;
  const tok = readCookie(req);
  const [exp, sig] = tok.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEq(sig, sign(exp));
}

export function setSession(res) {
  const exp = String(Date.now() + TTL);
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TTL / 1000}${secure}`);
}

export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function withAuth(handler) {
  return async (req, res) => {
    if (!isAuthed(req)) return res.status(401).json({ success: false, error: 'Sign in required' });
    try {
      return await handler(req, res);
    } catch (e) {
      console.error('[api]', req.url, e);
      return res.status(500).json({ success: false, error: 'Server error: ' + e.message });
    }
  };
}

export function readBody(req) {
  const b = req.body;
  if (!b) return {};
  if (typeof b === 'string') { try { return JSON.parse(b); } catch (e) { return {}; } }
  return b;
}
