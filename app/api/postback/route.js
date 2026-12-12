/* Offerwall postbacks: https://YOUR-SITE/api/postback?wall=ID&... (set this as postbackBaseUrl in Settings).
 * Optional IP allow-list: ALLOWED_IPS = {"adgate":["52.42.57.125", ...]} (JSON) in Vercel environment variables. */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { run } = require('../../../lib/server.cjs');
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_ALLOWED_IPS = {
  adgate: ['52.42.57.125', '54.186.70.83', '52.39.181.185', '54.190.14.75', '52.11.36.128', '54.191.9.88', '3.21.111.51', '3.135.140.42', '3.133.245.65']
};

/** Reads the body of a POST postback: form, multipart, JSON or plain key=value text. */
async function bodyParams(req) {
  if (req.method !== 'POST') return {};
  const type = (req.headers.get('content-type') || '').toLowerCase();
  try {
    if (type.includes('application/json')) { const j = await req.json(); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; }
    if (type.includes('multipart/form-data')) { const f = await req.formData(); const o = {}; for (const [k, v] of f.entries()) if (typeof v === 'string') o[k] = v; return o; }
    const text = await req.text();
    if (!text) return {};
    if (/^\s*\{/.test(text)) { try { return JSON.parse(text); } catch (e) {} }
    return Object.fromEntries(new URLSearchParams(text).entries());
  } catch (e) { return {}; }
}

async function handle(req) {
  const url = new URL(req.url), body = await bodyParams(req);
  // Query string wins when a value is sent in both places.
  const params = {};
  for (const [k, v] of Object.entries(body)) if (v != null && typeof v !== 'object') params[k] = String(v);
  Object.assign(params, Object.fromEntries(url.searchParams.entries()));
  const wall = params.wall || '';
  let allowed = DEFAULT_ALLOWED_IPS;
  if (process.env.ALLOWED_IPS) { try { allowed = JSON.parse(process.env.ALLOWED_IPS); } catch (e) {} }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const list = allowed[wall];
  if (Array.isArray(list) && list.length && !list.includes(ip)) return new Response('ERROR ip not allowed: ' + ip, { status: 403 });
  const r = await run({ ...params, action: 'postback', ip });
  const text = r.ok ? String(r.data) : 'ERROR ' + r.error;
  return new Response(text, { status: r.ok ? 200 : 400, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export async function GET(req) { return handle(req); }
export async function POST(req) { return handle(req); }
