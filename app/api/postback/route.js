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

export async function GET(req) {
  const url = new URL(req.url), params = Object.fromEntries(url.searchParams.entries());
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
