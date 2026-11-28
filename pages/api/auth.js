// GET: is sign-in required / signed in?  POST {password}: sign in.  DELETE: sign out.
import { authEnabled, isAuthed, checkPassword, setSession, clearSession, readBody } from '../../lib/auth';

const attempts = globalThis.__eduLogin || (globalThis.__eduLogin = {});

export default function handler(req, res) {
  if (req.method === 'GET') return res.json({ success: true, required: authEnabled(), authed: isAuthed(req) });
  if (req.method === 'POST') {
    if (!authEnabled()) return res.json({ success: true, authed: true });
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0];
    const a = attempts[ip] || (attempts[ip] = { n: 0, until: 0 });
    if (a.until > Date.now()) return res.status(429).json({ success: false, error: 'Too many attempts. Try again in a minute.' });
    if (!checkPassword(readBody(req).password)) {
      a.n++; if (a.n >= 5) { a.until = Date.now() + 60000; a.n = 0; }
      return res.status(401).json({ success: false, error: 'Incorrect password' });
    }
    a.n = 0; setSession(res);
    return res.json({ success: true, authed: true });
  }
  if (req.method === 'DELETE') { clearSession(res); return res.json({ success: true, authed: false }); }
  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
