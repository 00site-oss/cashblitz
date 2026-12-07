/**
 * CashBlitz postback relay for Vercel (Node.js serverless function)
 * -----------------------------------------------------------------
 * Vercel turns this file into:  https://YOUR-SITE.vercel.app/api/postback
 *
 * What it does: offerwalls send postbacks here → it checks the sender's IP (optional),
 * forwards the postback to your Google Apps Script, follows Google's redirect, and replies
 * to the offerwall with a clean HTTP 200 (or 400/403 on errors so the network can retry).
 *
 * Setup (no code editing needed):
 *   Vercel → your project → Settings → Environment Variables:
 *     APPS_SCRIPT_URL = https://script.google.com/macros/s/XXXX/exec      (required)
 *     ALLOWED_IPS     = {"adgate":["52.42.57.125","54.186.70.83"]}          (optional JSON)
 *   Redeploy. Then in the site: Admin → Site Settings → postbackBaseUrl =
 *     https://YOUR-SITE.vercel.app/api/postback
 */

// Used only when the ALLOWED_IPS environment variable is not set. Empty list = allow any IP.
// Only add IPs the network itself publishes.
const DEFAULT_ALLOWED_IPS = {
  adgate: ['52.42.57.125', '54.186.70.83', '52.39.181.185', '54.190.14.75', '52.11.36.128', '54.191.9.88', '3.21.111.51', '3.135.140.42', '3.133.245.65']
};

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  const target = process.env.APPS_SCRIPT_URL;
  if (!target) {
    res.statusCode = 500;
    return res.end('ERROR relay not configured: set APPS_SCRIPT_URL in Vercel environment variables');
  }

  const url = new URL(req.url, 'http://relay.local');
  const params = url.searchParams;
  const wall = params.get('wall') || '';

  let allowed = DEFAULT_ALLOWED_IPS;
  if (process.env.ALLOWED_IPS) {
    try { allowed = JSON.parse(process.env.ALLOWED_IPS); } catch (e) { /* bad JSON: keep defaults */ }
  }
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const list = allowed[wall];
  if (Array.isArray(list) && list.length && !list.includes(ip)) {
    res.statusCode = 403;
    return res.end('ERROR ip ' + ip + ' not allowed');
  }

  params.set('action', 'postback'); // this relay only ever forwards postbacks
  const forward = target + (target.includes('?') ? '&' : '?') + params.toString();

  let body;
  try {
    const r = await fetch(forward, { redirect: 'follow' });
    body = (await r.text()).trim();
  } catch (e) {
    res.statusCode = 502; // network will retry later
    return res.end('ERROR relay could not reach Apps Script: ' + e.message);
  }
  res.statusCode = body.indexOf('ERROR') === 0 ? 400 : 200;
  return res.end(body);
};
