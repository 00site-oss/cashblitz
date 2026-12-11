/* Synchronous bridge to PostgreSQL (and outgoing HTTPS) for the shared core logic.
 *
 * core.cjs was written for Google Sheets, where every read and write is synchronous.
 * To run it unchanged on PostgreSQL, the async database driver lives in a worker thread
 * and the request thread waits for each answer (Atomics.wait + receiveMessageOnPort).
 *
 * DATABASE_URL = postgres://...      → PostgreSQL (Neon, Supabase, any server)
 * DATABASE_URL = pglite:memory       → in-memory PostgreSQL (local tests only)
 */
try { require('pg'); } catch (e) { /* keeps pg in the Vercel bundle; the worker loads it */ }
const { Worker, MessageChannel, receiveMessageOnPort } = require('node:worker_threads');
const path = require('node:path');

const WORKER = `
const { workerData } = require('node:worker_threads');
const { createRequire } = require('node:module');
const req = createRequire(workerData.base);
const port = workerData.port;
const url = workerData.url || '';
let pool = null, lite = null, client = null;

async function db() {
  if (url.startsWith('pglite:')) {
    if (!lite) { const { PGlite } = req('@electric-sql/pglite'); const where = url.slice(7); lite = where && where !== 'memory' ? new PGlite(where) : new PGlite(); await lite.waitReady; }
    return null;
  }
  if (!pool) {
    const { Pool } = req('pg');
    pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 20000, ssl: /localhost|127\\.0\\.0\\.1/.test(url) ? false : { rejectUnauthorized: false } });
  }
  return pool;
}
async function q(sql, params) {
  await db();
  if (lite) return (await lite.query(sql, params || [])).rows;
  if (client) return (await client.query(sql, params || [])).rows;
  return (await pool.query(sql, params || [])).rows;
}
async function handle(m) {
  switch (m.op) {
    case 'begin':
      await db();
      if (lite) { await lite.query('BEGIN'); return true; }
      client = await pool.connect();
      await client.query('BEGIN');
      if (m.lock) await client.query('SELECT pg_advisory_xact_lock(724301)');
      return true;
    case 'commit':
    case 'rollback':
      try { if (lite) await lite.query(m.op.toUpperCase()); else if (client) await client.query(m.op.toUpperCase()); }
      finally { if (client) { client.release(); client = null; } }
      return true;
    case 'q': return q(m.sql, m.params);
    case 'exec': {
      await db();
      if (lite) { await lite.exec(m.sql); return true; }
      await pool.query(m.sql); return true;
    }
    case 'http': {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
      try {
        const r = await fetch(m.url, { method: (m.method || 'GET').toUpperCase(), headers: Object.assign(m.body != null ? { 'Content-Type': 'application/json' } : {}, m.headers || {}), body: m.body == null ? undefined : m.body, redirect: 'follow', signal: ctl.signal });
        return { status: r.status, body: await r.text() };
      } finally { clearTimeout(t); }
    }
  }
  throw new Error('bad op ' + m.op);
}
port.on('message', async ({ m, sab }) => {
  const flag = new Int32Array(sab);
  let out;
  try { out = { result: await handle(m) }; } catch (e) { out = { error: String(e && e.message || e) }; }
  port.postMessage(out);
  Atomics.store(flag, 0, 1);
  Atomics.notify(flag, 0);
});
`;

let state = null;
function start() {
  const { port1, port2 } = new MessageChannel();
  const worker = new Worker(WORKER, { eval: true, workerData: { port: port2, url: process.env.DATABASE_URL || '', base: path.join(process.cwd(), 'package.json') }, transferList: [port2] });
  worker.unref();
  worker.on('error', (e) => { console.error('db worker error', e); state = null; });
  worker.on('exit', () => { state = null; });
  state = { worker, port: port1 };
}

/** Runs one operation in the worker and waits for the answer. */
function call(m, timeoutMs) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set. Add your Neon connection string in Vercel → Settings → Environment Variables.');
  if (!state) start();
  const sab = new SharedArrayBuffer(4), flag = new Int32Array(sab);
  state.port.postMessage({ m, sab });
  const res = Atomics.wait(flag, 0, 0, timeoutMs || 25000);
  const msg = receiveMessageOnPort(state.port);
  if (res === 'timed-out' || !msg) { try { state.worker.terminate(); } catch (e) {} state = null; throw new Error('The database did not answer in time. Please try again.'); }
  if (msg.message.error) throw new Error(msg.message.error);
  return msg.message.result;
}

module.exports = { call };
