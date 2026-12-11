/* Background job (release held offers, check crypto payouts). Vercel runs it daily (vercel.json);
 * for every 5 minutes use a free service like cron-job.org: GET /api/cron?key=YOUR_CRON_SECRET */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { cron } = require('../../../lib/server.cjs');
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const secret = process.env.CRON_SECRET || '';
  const key = new URL(req.url).searchParams.get('key') || (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!secret || key !== secret) return new Response('Unauthorized', { status: 401 });
  try { return Response.json({ ok: true, data: await cron() }); }
  catch (e) { return Response.json({ ok: false, error: String(e.message || e) }, { status: 500 }); }
}
