// Data access layer. Uses MongoDB when MONGODB_URI is set and reachable; otherwise an
// in-process memory store that starts EMPTY (no sample records) and is lost on restart.
import { MongoClient, ObjectId } from 'mongodb';
import { randomBytes } from 'crypto';

const g = globalThis;
if (!g.__eduDb) g.__eduDb = { client: null, promise: null, failedAt: 0, error: null };
if (!g.__eduMem) g.__eduMem = {};
const state = g.__eduDb;
const mem = g.__eduMem;

export async function getDb() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) { state.error = 'MONGODB_URI is not set'; return null; }
  if (state.client) return state.client.db();
  if (!state.promise) {
    if (state.failedAt && Date.now() - state.failedAt < 15000) return null;
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 6000, maxPoolSize: 10 });
    state.promise = client.connect()
      .then(c => { state.client = c; state.error = null; return c; })
      .catch(e => { state.failedAt = Date.now(); state.error = e.message; state.promise = null; return null; });
  }
  const c = await state.promise;
  return c ? c.db() : null;
}

export function dbError() { return state.error; }

const toId = id => (typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id) ? new ObjectId(id) : id);
const norm = d => {
  if (!d) return d;
  const { _id, ...rest } = d;
  return { id: String(_id), ...rest };
};
const sorter = sort => {
  const desc = sort.startsWith('-'), key = desc ? sort.slice(1) : sort;
  return (a, b) => {
    const x = a[key], y = b[key];
    if (x === y) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x > y ? 1 : -1) * (desc ? -1 : 1);
  };
};
const matches = (doc, filter) => Object.entries(filter).every(([k, v]) => doc[k] === v);

function mongoRepo(col) {
  return {
    async list({ filter = {}, sort = '-createdAt', limit = 5000 } = {}) {
      const desc = sort.startsWith('-'), key = desc ? sort.slice(1) : sort;
      const docs = await col.find(filter).sort({ [key]: desc ? -1 : 1, _id: -1 }).limit(limit).toArray();
      return docs.map(norm);
    },
    async get(id) { return norm(await col.findOne({ _id: toId(id) })); },
    async create(doc) { const r = await col.insertOne(doc); return norm({ _id: r.insertedId, ...doc }); },
    async update(id, patch) {
      const r = await col.findOneAndUpdate({ _id: toId(id) }, { $set: patch }, { returnDocument: 'after' });
      return norm(r); // driver v6+: returns the document (or null)
    },
    async remove(id) { const r = await col.deleteOne({ _id: toId(id) }); return r.deletedCount > 0; },
    async count(filter = {}) { return col.countDocuments(filter); }
  };
}

function memRepo(name) {
  if (!mem[name]) mem[name] = [];
  const arr = mem[name];
  return {
    async list({ filter = {}, sort = '-createdAt', limit = 5000 } = {}) {
      return arr.filter(d => matches(d, filter)).sort(sorter(sort)).slice(0, limit).map(d => ({ ...d }));
    },
    async get(id) { const d = arr.find(x => x.id === id); return d ? { ...d } : null; },
    async create(doc) { const d = { id: randomBytes(12).toString('hex'), ...doc }; arr.push(d); return { ...d }; },
    async update(id, patch) { const d = arr.find(x => x.id === id); if (!d) return null; Object.assign(d, patch); return { ...d }; },
    async remove(id) { const i = arr.findIndex(x => x.id === id); if (i < 0) return false; arr.splice(i, 1); return true; },
    async count(filter = {}) { return arr.filter(d => matches(d, filter)).length; }
  };
}

export async function repo(name) {
  const db = await getDb();
  return db ? mongoRepo(db.collection(name)) : memRepo(name);
}

export async function isConnected() { return !!(await getDb()); }

// Single settings document
export async function getSettings() {
  const db = await getDb();
  if (db) {
    const d = await db.collection('settings').findOne({ _id: 'main' });
    if (!d) return {};
    const { _id, ...rest } = d;
    return rest;
  }
  return mem.__settings ? JSON.parse(JSON.stringify(mem.__settings)) : {};
}

export async function saveSettings(patch) {
  const current = await getSettings();
  const merged = deepMerge(current, patch);
  merged.updatedAt = new Date().toISOString();
  const db = await getDb();
  if (db) await db.collection('settings').replaceOne({ _id: 'main' }, merged, { upsert: true });
  else mem.__settings = merged;
  return merged;
}

function deepMerge(a, b) {
  const out = { ...(a || {}) };
  Object.entries(b || {}).forEach(([k, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = deepMerge(out[k], v);
    else out[k] = v;
  });
  return out;
}

// Activity log + outbound webhooks
export async function logActivity({ text, module = 0, icon = 'check', tone = 'bl', event = '', ref = null }) {
  const r = await repo('activities');
  const doc = { text, module, icon, tone, event, ref, createdAt: new Date().toISOString() };
  await r.create(doc);
  fireWebhooks(event, doc).catch(() => {});
  return doc;
}

async function fireWebhooks(event, doc) {
  if (!event) return;
  const s = await getSettings();
  const hooks = (s.webhooks || []).filter(h => h && h.active !== false && /^https?:\/\//i.test(h.url || '') && (h.event === '*' || h.event === event || (h.event || '').endsWith('.*') && event.startsWith(h.event.slice(0, -1))));
  await Promise.all(hooks.map(h => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 4000);
    return fetch(h.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, at: doc.createdAt, text: doc.text, ref: doc.ref }), signal: ctl.signal })
      .catch(() => {}).finally(() => clearTimeout(t));
  }));
}
