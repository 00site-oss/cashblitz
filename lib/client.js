/* Browser helpers: API calls, tokens and formatting. */
export const SITE = 'CashBlitz';
const KEYS = { site: 'cb_token', admin: 'cb_admin_token' };

export function getToken(kind = 'site') { try { return localStorage.getItem(KEYS[kind]) || ''; } catch (e) { return ''; } }
export function setToken(t, kind = 'site') { try { t ? localStorage.setItem(KEYS[kind], t) : localStorage.removeItem(KEYS[kind]); } catch (e) {} }

/** Calls the API. kind = 'site' or 'admin' decides which login token is sent. */
export async function api(action, params = {}, kind = 'site') {
  const body = { ...params, action };
  const tk = getToken(kind);
  if (tk && !body.token) body.token = tk;
  let r;
  try { r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch (e) { throw new Error('Cannot reach the server. Check your internet connection.'); }
  let j; try { j = await r.json(); } catch (e) { throw new Error('The server sent an unexpected answer (' + r.status + ').'); }
  if (!j.ok) {
    if (/log ?in|session/i.test(j.error || '') && /expired|not logged|log in again/i.test(j.error || '')) setToken('', kind);
    throw new Error(j.error || 'Something went wrong.');
  }
  return j.data;
}

export const CPD_DEFAULT = 1000;
export const fmt = {
  c: (n) => Math.round(Number(n) || 0).toLocaleString('en-US'),
  usd: (coins, cpd = CPD_DEFAULT) => '$' + ((Number(coins) || 0) / cpd).toFixed(2),
  money: (v) => '$' + (Number(v) || 0).toFixed(2),
  short: (v) => { v = Number(v) || 0; return '$' + (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'K' : v >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(v < 100 ? 2 : 0)); },
  date: (t) => (t ? new Date(Number(t)).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }) : '—'),
  dt: (t) => (t ? new Date(Number(t)).toLocaleString('en-US', { month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit' }) : '—'),
  ago: (t) => {
    const s = Math.max(0, (Date.now() - Number(t)) / 1000);
    return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago';
  },
  dur: (ms) => {
    ms = Math.max(0, ms); const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
    return (h ? h + 'h ' : '') + (h || m ? m + 'm ' : '') + s + 's';
  },
  mask: (n) => { n = String(n || ''); return (n.length <= 3 ? n : n.slice(0, 3)) + '***'; }
};

export function avatar(name) {
  let h = 0; for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return '/images/av-' + (h % 6) + '.svg';
}
const PAY = [[/litecoin|ltc/i, 'pay-ltc'], [/bitcoin|btc/i, 'pay-btc'], [/solana|sol\b/i, 'pay-sol'], [/doge/i, 'pay-doge'], [/paypal/i, 'pay-paypal'], [/amazon/i, 'pay-amazon'],
  [/steam/i, 'pay-steam'], [/roblox/i, 'pay-roblox'], [/visa/i, 'pay-visa']];
export function payIcon(name) {
  for (const [re, f] of PAY) if (re.test(name || '')) return '/images/' + f + '.svg';
  return '/images/gift-box.svg';
}
export function explorer(cur, hash) {
  const m = { btc: 'https://mempool.space/tx/', ltc: 'https://litecoinspace.org/tx/', doge: 'https://dogechain.info/tx/', sol: 'https://solscan.io/tx/' };
  return m[String(cur || '').toLowerCase()] ? m[String(cur).toLowerCase()] + hash : '';
}
