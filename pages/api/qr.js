// Real, scannable QR codes as SVG: /api/qr?text=...
import QRCode from 'qrcode';
import { withAuth } from '../../lib/auth';

export default withAuth(async (req, res) => {
  const text = String(req.query.text || '').slice(0, 500);
  if (!text) return res.status(400).json({ success: false, error: 'text is required' });
  const svg = await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0D1635', light: '#FFFFFF' } });
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'private, max-age=86400');
  return res.send(svg);
});
