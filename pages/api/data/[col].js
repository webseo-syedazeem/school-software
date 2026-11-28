// Generic, validated CRUD for every registered collection.
//   GET    /api/data/:col            list   (?q=search  &f.field=value  &sort=-createdAt  &limit=500  &enrich=1 for students)
//   GET    /api/data/:col?id=ID      one record
//   POST   /api/data/:col            create (JSON body)
//   PUT    /api/data/:col?id=ID      update (JSON body, partial)
//   DELETE /api/data/:col?id=ID      delete
import { COLLECTIONS, READ_ONLY, isAllowed } from '../../../lib/collections';
import { repo, logActivity, isConnected } from '../../../lib/db';
import { enrichedStudents } from '../../../lib/analytics';
import { withAuth, readBody } from '../../../lib/auth';

const MAX_STR = 20000;

function clean(v, depth = 0) {
  if (depth > 6) return undefined;
  if (typeof v === 'string') return v.slice(0, MAX_STR).trim();
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 2000).map(x => clean(x, depth + 1)).filter(x => x !== undefined);
  if (typeof v === 'object') {
    const o = {};
    Object.entries(v).forEach(([k, x]) => {
      if (k.startsWith('$') || k.includes('.') || k === '_id' || k === '__proto__' || k === 'constructor') return;
      const c = clean(x, depth + 1);
      if (c !== undefined) o[k] = c;
    });
    return o;
  }
  return undefined;
}

function sanitize(body, def) {
  const o = clean(body) || {};
  delete o.id; delete o.createdAt; delete o.updatedAt;
  (def.numbers || []).forEach(k => {
    if (o[k] === '' || o[k] === undefined) return;
    const n = Number(o[k]);
    if (Number.isFinite(n)) o[k] = n; else delete o[k];
  });
  return o;
}

const name = (def, doc) => String((doc && doc[def.title]) || def.label).slice(0, 80);

async function handler(req, res) {
  const col = String(req.query.col || '');
  if (!isAllowed(col)) return res.status(404).json({ success: false, error: `Unknown collection "${col}"` });
  const def = COLLECTIONS[col];
  const r = await repo(col);
  const id = req.query.id ? String(req.query.id) : '';
  const source = (await isConnected()) ? 'mongodb' : 'memory';

  if (req.method === 'GET') {
    if (id) {
      const doc = await r.get(id);
      return doc ? res.json({ success: true, data: doc, source }) : res.status(404).json({ success: false, error: 'Not found' });
    }
    let list;
    if (col === 'students' && req.query.enrich) list = await enrichedStudents(String(req.query.campus || ''));
    else list = await r.list({ sort: String(req.query.sort || '-createdAt'), limit: Math.min(5000, Number(req.query.limit) || 5000) });
    Object.entries(req.query).forEach(([k, v]) => {
      if (!k.startsWith('f.')) return;
      const key = k.slice(2);
      list = list.filter(d => String(d[key] ?? '') === String(v));
    });
    if (req.query.campus && !(col === 'students' && req.query.enrich)) list = list.filter(d => !d.campus || d.campus === req.query.campus);
    const q = String(req.query.q || '').toLowerCase().trim();
    if (q) list = list.filter(d => Object.values(d).some(v => (typeof v === 'string' || typeof v === 'number') && String(v).toLowerCase().includes(q)));
    return res.json({ success: true, data: list, source });
  }

  if (READ_ONLY[col]) return res.status(405).json({ success: false, error: 'This collection is read-only' });

  if (req.method === 'POST') {
    const doc = sanitize(readBody(req), def);
    const missing = (def.required || []).filter(k => doc[k] === undefined || doc[k] === '' || doc[k] === null);
    if (missing.length) return res.status(400).json({ success: false, error: `Missing required field(s): ${missing.join(', ')}` });
    const badType = (def.required || []).concat(def.title).filter(k => doc[k] !== undefined && typeof doc[k] === 'object');
    if (badType.length) return res.status(400).json({ success: false, error: `Field(s) must be text or numbers: ${badType.join(', ')}` });
    if (col === 'students' && !doc.studentId) doc.studentId = 'S-' + Date.now().toString(36).toUpperCase();
    if (col === 'students') {
      const dup = (await r.list()).find(s => s.studentId === doc.studentId);
      if (dup) return res.status(409).json({ success: false, error: `Student ID ${doc.studentId} already exists` });
    }
    if (col === 'invoices' && !doc.invoiceNo) doc.invoiceNo = 'INV-' + Date.now().toString(36).toUpperCase();
    const now = new Date().toISOString();
    doc.createdAt = now; doc.updatedAt = now;
    const created = await r.create(doc);
    await logActivity({ text: `${def.label} added: ${name(def, created)}`, module: def.module, icon: def.icon, tone: def.tone, event: `${col}.created`, ref: { col, id: created.id } });
    return res.status(201).json({ success: true, data: created, source });
  }

  if (req.method === 'PUT') {
    if (!id) return res.status(400).json({ success: false, error: 'id is required' });
    const patch = sanitize(readBody(req), def);
    const log = typeof patch._log === 'string' ? patch._log.slice(0, 300) : ''; delete patch._log;
    const badType = (def.required || []).concat(def.title).filter(k => patch[k] !== undefined && (typeof patch[k] === 'object' || patch[k] === ''));
    if (badType.length) return res.status(400).json({ success: false, error: `Field(s) cannot be empty or objects: ${badType.join(', ')}` });
    patch.updatedAt = new Date().toISOString();
    const updated = await r.update(id, patch);
    if (!updated) return res.status(404).json({ success: false, error: 'Not found' });
    if (!def.quietUpdates || log) await logActivity({ text: log || `${def.label} updated: ${name(def, updated)}`, module: def.module, icon: def.icon, tone: def.tone, event: `${col}.updated`, ref: { col, id } });
    return res.json({ success: true, data: updated, source });
  }

  if (req.method === 'DELETE') {
    if (!id) return res.status(400).json({ success: false, error: 'id is required' });
    const doc = await r.get(id);
    if (!doc) return res.status(404).json({ success: false, error: 'Not found' });
    await r.remove(id);
    await logActivity({ text: `${def.label} deleted: ${name(def, doc)}`, module: def.module, icon: 'x', tone: 'ro', event: `${col}.deleted`, ref: { col, id } });
    return res.json({ success: true, source });
  }

  res.setHeader('Allow', 'GET, POST, PUT, DELETE');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}

export default withAuth(handler);
