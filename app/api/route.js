import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { run } = require('../../lib/server.cjs');
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req) {
  let p = {};
  try { p = await req.json(); } catch (e) { return Response.json({ ok: false, error: 'Bad request' }, { status: 400 }); }
  if (!p || typeof p !== 'object' || p.action === 'postback') return Response.json({ ok: false, error: 'Bad request' }, { status: 400 });
  p.ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return Response.json(await run(p), { headers: { 'Cache-Control': 'no-store' } });
}
export async function GET() {
  return Response.json({ ok: true, data: 'CashBlitz API is running.' });
}
