/* Runs the shared CashBlitz logic (core.cjs) on PostgreSQL. One request = one transaction. */
const crypto = require('node:crypto');
const { call } = require('./bridge.cjs');
const { CB_Core, CB_Seed, CB_SCHEMA } = require('./core.cjs');

// Actions that only read data run without the global write lock.
const READ_ONLY = { publicStats: 1, chatList: 1, leaderboard: 1, me: 1, offerwalls: 1, transactions: 1, rewards: 1, myWithdrawals: 1, referrals: 1,
  myOffers: 1, notifications: 1, poll: 1, dailyGoal: 1, event: 1, giftBrands: 1, giftBrand: 1, adminGiftbitStatus: 1, adminPayoutStatus: 1, adminStats: 1,
  adminUsers: 1, adminUser: 1, adminWithdrawals: 1, adminRewards: 1, adminPromos: 1, adminLeaderboard: 1, adminSettings: 1, adminLogs: 1, adminPostbacks: 1,
  adminWalls: 1, adminTickets: 1 };

const q = (sql, params) => call({ op: 'q', sql, params });
const qi = (name) => '"' + String(name).replace(/"/g, '') + '"';

/* ---------- tables ---------- */
let ready = false;
const DEADLOCK = /deadlock detected|lock timeout|could not obtain lock|could not serialize/i;
function pause(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }

/** Adds only the tables / columns / indexes that are missing, under the same lock writes use. */
function migrate() {
  const have = new Set(q("SELECT table_name || '.' || column_name AS k FROM information_schema.columns WHERE table_schema = current_schema()").map((r) => r.k));
  const idx = new Set(q('SELECT indexname FROM pg_indexes WHERE schemaname = current_schema()').map((r) => r.indexname));
  const todo = [];
  if (!have.has('Secrets.id')) todo.push('CREATE TABLE IF NOT EXISTS "Secrets" (id text PRIMARY KEY, value text NOT NULL DEFAULT \'\')');
  for (const [t, cols] of Object.entries(CB_SCHEMA)) {
    if (!have.has(t + '.id')) todo.push(`CREATE TABLE IF NOT EXISTS ${qi(t)} (_n bigserial, id text PRIMARY KEY)`);
    for (const c of cols) if (c !== 'id' && !have.has(t + '.' + c)) todo.push(`ALTER TABLE ${qi(t)} ADD COLUMN IF NOT EXISTS ${qi(c)} text NOT NULL DEFAULT ''`);
  }
  if (!idx.has('tx_user')) todo.push('CREATE INDEX IF NOT EXISTS tx_user ON "Transactions" ("userId")');
  if (!idx.has('wd_user')) todo.push('CREATE INDEX IF NOT EXISTS wd_user ON "Withdrawals" ("userId")');
  if (!todo.length) return;
  call({ op: 'begin', lock: true });
  try {
    q("SET LOCAL lock_timeout = '15s'");
    for (const sql of todo) q(sql);
    call({ op: 'commit' });
  } catch (e) { try { call({ op: 'rollback' }); } catch (x) {} throw e; }
}

function ensureSchema() {
  if (ready) return;
  for (let i = 0; ; i++) {
    try { migrate(); break; } catch (e) { if (i < 4 && DEADLOCK.test(String(e && e.message))) { pause(300 * (i + 1)); continue; } throw e; }
  }
  ready = true;
  // First start: default settings, rewards, offerwalls and the admin account.
  transaction(true, (store, env) => {
    if (!store.all('Settings').length || !store.all('Users').length) {
      CB_Seed(store, env, { adminPassword: process.env.ADMIN_PASSWORD || '', adminEmail: process.env.ADMIN_EMAIL || '' });
    }
  });
}

/** Table store with the same interface as the Google Sheets store (all / insert / update / remove). */
class PgStore {
  constructor() { this.cache = {}; }
  cols(t) { const c = CB_SCHEMA[t]; if (!c) throw new Error('Unknown table ' + t); return c; }
  all(t) {
    if (!this.cache[t]) {
      this.cols(t);
      this.cache[t] = q(`SELECT * FROM ${qi(t)} ORDER BY _n`).map((r) => { const o = {}; for (const k in r) if (k !== '_n') o[k] = r[k] == null ? '' : r[k]; return o; });
    }
    return this.cache[t];
  }
  insert(t, r) {
    const rows = this.all(t), cols = this.cols(t).filter((c) => c in r);
    if (!cols.includes('id')) throw new Error('Row without id in ' + t);
    q(`INSERT INTO ${qi(t)} (${cols.map(qi).join(',')}) VALUES (${cols.map((_, i) => '$' + (i + 1)).join(',')})`, cols.map((c) => (r[c] == null ? '' : String(r[c]))));
    const o = Object.assign({}, r); rows.push(o); return o;
  }
  update(t, id, p) {
    const rows = this.all(t), row = rows.find((x) => String(x.id) === String(id));
    if (!row) return;
    const cols = this.cols(t).filter((c) => c !== 'id' && c in p);
    Object.assign(row, p);
    if (!cols.length) return;
    q(`UPDATE ${qi(t)} SET ${cols.map((c, i) => qi(c) + '=$' + (i + 2)).join(',')} WHERE id=$1`, [String(id)].concat(cols.map((c) => (p[c] == null ? '' : String(p[c])))));
  }
  remove(t, id) {
    const rows = this.all(t), i = rows.findIndex((x) => String(x.id) === String(id));
    q(`DELETE FROM ${qi(t)} WHERE id=$1`, [String(id)]);
    if (i >= 0) rows.splice(i, 1);
  }
}

/* ---------- environment for core.cjs ---------- */
const memCache = new Map();
function makeEnv(mails) {
  return {
    now: () => Date.now(),
    hash: (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex'),
    digest: (algo, text, key) => {
      const a = String(algo).toLowerCase();
      if (a.startsWith('hmac-')) return crypto.createHmac(a.slice(5), key || '').update(String(text), 'utf8').digest('hex');
      return crypto.createHash(a).update(String(text), 'utf8').digest('hex');
    },
    rand: (n) => crypto.randomBytes(Math.ceil(n / 2) + 1).toString('hex').slice(0, n),
    sendMail: (to, subject, body) => { if (to) mails.push({ to, subject, body }); },
    http: (r) => call({ op: 'http', url: r.url, method: r.method, headers: r.headers, body: r.body }, 30000),
    cache: (k, v, secs) => {
      if (v === undefined) { const e = memCache.get(k); return e && e.exp > Date.now() ? e.v : null; }
      memCache.set(k, { v: String(v), exp: Date.now() + (secs || 1800) * 1000 }); return null;
    },
    secret: (k, v) => {
      if (v === undefined) { const r = q('SELECT value FROM "Secrets" WHERE id=$1', [k]); return r[0] ? r[0].value : ''; }
      if (v === null || v === '') q('DELETE FROM "Secrets" WHERE id=$1', [k]);
      else q('INSERT INTO "Secrets"(id,value) VALUES($1,$2) ON CONFLICT (id) DO UPDATE SET value=EXCLUDED.value', [k, String(v)]);
      return '';
    },
    totp: (secret) => {
      const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
      for (const c of String(secret).toUpperCase().replace(/[^A-Z2-7]/g, '')) bits += alpha.indexOf(c).toString(2).padStart(5, '0');
      const bytes = []; for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.substr(i, 8), 2));
      const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
      const h = crypto.createHmac('sha1', Buffer.from(bytes)).update(msg).digest(), o = h[19] & 15;
      const code = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
      return String(code % 1000000).padStart(6, '0');
    }
  };
}

/* ---------- email (optional, via Resend) ---------- */
async function sendMails(mails) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !mails.length) return;
  const from = process.env.MAIL_FROM || 'CashBlitz <onboarding@resend.dev>';
  await Promise.allSettled(mails.map((m) => fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [m.to], subject: m.subject, text: m.body })
  })));
}

/* ---------- running actions ---------- */
let mailBox = [];
function transaction(lock, fn) {
  call({ op: 'begin', lock });
  try {
    const mails = [], store = new PgStore(), env = makeEnv(mails);
    const out = fn(store, env);
    call({ op: 'commit' });
    mailBox = mailBox.concat(mails);
    return out;
  } catch (e) {
    try { call({ op: 'rollback' }); } catch (x) {}
    throw e;
  }
}

/** Runs one API action. Returns { ok, data } or { ok: false, error }. */
async function run(p) {
  try {
    ensureSchema();
    const action = String(p.action || '');
    if (action === 'adminImport') return { ok: true, data: importTable(p) };
    // Reads that clash with another request are simply run again (nothing was saved).
    for (let i = 0; ; i++) {
      try { return { ok: true, data: transaction(!READ_ONLY[action], (store, env) => CB_Core(store, env).handle(action, p)) }; }
      catch (e) { if (READ_ONLY[action] && i < 2 && DEADLOCK.test(String(e && e.message))) { pause(150 * (i + 1)); continue; } throw e; }
    }
  } catch (e) {
    const msg = String((e && e.message) || e);
    return { ok: false, error: DEADLOCK.test(msg) ? 'The server was busy for a moment. Please try again.' : msg };
  } finally {
    const m = mailBox; mailBox = [];
    await sendMails(m).catch(() => {});
  }
}

/** Background job: release held offers, check crypto payouts. */
async function cron() {
  ensureSchema();
  return transaction(true, (store, env) => {
    const core = CB_Core(store, env);
    return { payouts: core.syncPayouts ? core.syncPayouts() : 0 };
  });
}

/* ---------- import from the old Google Sheet ---------- */
function importTable(p) {
  return transaction(true, (store, env) => {
    const core = CB_Core(store, env);
    core.handle('adminSettings', { token: p.token }); // throws unless an admin is logged in
    const t = String(p.table || ''), cols = CB_SCHEMA[t];
    if (!cols || t === 'Sessions') throw new Error('Cannot import table ' + t);
    const rows = Array.isArray(p.rows) ? p.rows : [];
    const sess = q('SELECT "userId" FROM "Sessions" WHERE id=$1', [String(p.token || '')])[0];
    const meId = sess ? String(sess.userId) : '';
    // Keep the logged-in admin while Users is replaced, so the next chunks still work.
    if (p.first) q(t === 'Users' ? `DELETE FROM ${qi(t)} WHERE id<>$1` : `DELETE FROM ${qi(t)}`, t === 'Users' ? [meId] : undefined);
    let n = 0;
    for (const r of rows) {
      const id = r && r.id != null ? String(r.id).trim() : '';
      if (!id) continue;
      const use = cols.filter((c) => r[c] != null && r[c] !== '');
      if (!use.includes('id')) use.unshift('id');
      q(`INSERT INTO ${qi(t)} (${use.map(qi).join(',')}) VALUES (${use.map((_, i) => '$' + (i + 1)).join(',')}) ON CONFLICT (id) DO UPDATE SET ${use.filter((c) => c !== 'id').map((c) => qi(c) + '=EXCLUDED.' + qi(c)).join(',') || 'id=EXCLUDED.id'}`,
        use.map((c) => (c === 'id' ? id : String(r[c]))));
      n++;
    }
    if (t === 'Users' && meId) {
      // If the Sheet has an admin with the same username, switch this login to that account.
      const me = q('SELECT username FROM "Users" WHERE id=$1', [meId])[0];
      const twin = me && q('SELECT id FROM "Users" WHERE lower(username)=lower($1) AND id<>$2 LIMIT 1', [me.username, meId])[0];
      if (twin) {
        q('UPDATE "Users" SET role=$1 WHERE id=$2', ['admin', twin.id]);
        q('UPDATE "Sessions" SET "userId"=$1 WHERE "userId"=$2', [twin.id, meId]);
        q('DELETE FROM "Users" WHERE id=$1', [meId]);
      }
    }
    return { table: t, imported: n };
  });
}

module.exports = { run, cron, READ_ONLY };
