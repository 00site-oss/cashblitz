/* CashBlitz shared UI: helpers + frame (header, icon nav, sidebar, chat, payouts, ticker, notifications, login modal) */
(function () {
  var U = CB.ui = {};
  var CFG = window.CB_CONFIG || {};
  U.cpd = 1000; U.me = null; U.meData = {};

  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.c = function (n) { n = Number(n || 0); var a = Math.abs(n), s = a % 1 ? a.toFixed(2).replace(/0$/, '') : String(Math.round(a)); return (n < 0 ? '−' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  U.usd = function (n) { return '$' + (Number(n || 0) / U.cpd).toFixed(2); };
  U.coin = function (n) { return '<span class="' + (Number(n) < 0 ? 'neg' : 'pos') + '">' + (Number(n) > 0 ? '+' : '') + U.c(n) + '</span>'; };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  U.date = function (t) { if (!t) return '—'; var d = new Date(Number(t)); return pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + '/' + String(d.getFullYear()).slice(2); };
  U.dt = function (t) { if (!t) return '—'; var d = new Date(Number(t)), h = d.getHours(); return U.date(t) + ' ' + ((h % 12) || 12) + ':' + pad(d.getMinutes()) + (h < 12 ? 'am' : 'pm'); };
  U.ago = function (t) { var s = Math.max(0, (Date.now() - Number(t)) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
  U.dur = function (ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return (d ? d + 'd ' : '') + (d || h ? h + 'h ' : '') + m + 'm ' + pad(s % 60) + 's'; };
  U.bd = function (s, label) { return '<span class="bd b-' + U.esc(s) + '">' + U.esc(label || s) + '</span>'; };
  U.say = function (el, text, kind) { if (typeof el === 'string') el = U.$(el); if (!el) return; el.className = 'msg ' + (kind || 'err'); el.textContent = text; el.classList.remove('hidden'); };
  U.err = function (e) { alert(e && e.message ? e.message : e); };
  U.fd = function (f) { var o = {}; U.$$('input,select,textarea', f).forEach(function (i) { if (i.name) o[i.name] = i.type === 'checkbox' ? i.checked : i.value; }); return o; };
  U.busy = function (b, on) { if (!b) return; if (on) { b.dataset.l = b.textContent; b.disabled = true; b.textContent = 'Please wait...'; } else { b.disabled = false; if (b.dataset.l) b.textContent = b.dataset.l; } };
  U.qs = function (k) { var m = new RegExp('[?&]' + k + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; };
  U.table = function (cols, rows, empty) {
    return '<div class="tw"><table class="t"><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.join('') : '<tr><td class="empty" colspan="' + cols.length + '">' + (empty || 'Nothing here yet.') + '</td></tr>') + '</tbody></table></div>';
  };
  U.box = function (head, body, cls) { return '<div class="box"><div class="bh ' + (cls || '') + '">' + head + '</div>' + body + '</div>'; };
  U.lvl = function (n, admin) { return admin ? '<span class="role">Owner</span>' : '<span class="lv">' + n + '</span>'; };
  var COLORS = ['#4fa51a', '#1667b8', '#7b3fb8', '#e0700b', '#c0261b', '#0f9d8a', '#b8337a', '#5b7fa8'];
  U.av = function (name, level, cls) {
    name = String(name || '?'); var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
    return '<span class="av ' + (cls || '') + '" style="background:' + COLORS[h % COLORS.length] + '">' + U.esc(name.charAt(0)) + (level ? '<i>' + level + '</i>' : '') + '</span>';
  };
  var EXPLORER = { btc: 'https://mempool.space/tx/', ltc: 'https://litecoinspace.org/tx/', doge: 'https://blockchair.com/dogecoin/transaction/', sol: 'https://solscan.io/tx/',
    eth: 'https://etherscan.io/tx/', usdterc20: 'https://etherscan.io/tx/', usdc: 'https://etherscan.io/tx/', trx: 'https://tronscan.org/#/transaction/', usdttrc20: 'https://tronscan.org/#/transaction/',
    bnbbsc: 'https://bscscan.com/tx/', ton: 'https://tonviewer.com/transaction/', bch: 'https://blockchair.com/bitcoin-cash/transaction/', xrp: 'https://xrpscan.com/tx/' };
  /* Shows a withdrawal's payment reference: blockchain hash (linked to an explorer), else note/address. */
  U.payRef = function (w) {
    if (w.txHash) {
      var short = w.txHash.slice(0, 10) + '…' + w.txHash.slice(-6), url = EXPLORER[String(w.currency).toLowerCase()];
      var demo = String(w.payoutId).indexOf('DEMO-') === 0;
      return '<span title="' + U.esc(w.txHash) + '">TX: ' + (url && !demo ? '<a class="mono" target="_blank" rel="noopener" href="' + url + encodeURIComponent(w.txHash) + '">' + U.esc(short) + '</a>' : '<span class="mono">' + U.esc(short) + '</span>' + (demo ? ' <span class="muted">(demo)</span>' : '')) + '</span>' +
        (w.cryptoAmount ? '<div class="muted">' + U.esc(w.cryptoAmount) + ' ' + U.esc(String(w.currency).toUpperCase()) + '</div>' : '');
    }
    if (w.status === 'Processing') return '<span class="y">&#9889; Sending…</span>' + (w.note ? '<div class="muted">' + U.esc(w.note) + '</div>' : '');
    return w.note ? '<span class="mono">' + U.esc(w.note) + '</span>' : '<span class="muted">' + U.esc(w.address || '—') + '</span>';
  };
  U.siteBase = function () { var s = U.meData && U.meData.siteUrl; return (s || location.href.replace(/[^\/]*([?#].*)?$/, '')).replace(/\/?$/, '/'); };
  U.modal = function (html, wide) {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="panel' + (wide ? ' wide' : '') + '"><span class="close" title="Close">&times;</span>' + html + '</div>';
    document.body.appendChild(m);
    m.onclick = function (e) { if (e.target === m || e.target.classList.contains('close')) U.closeModal(m); };
    return m;
  };
  U.closeModal = function (m) { (m ? [m] : U.$$('.modal')).forEach(function (x) { if (x.onclose) x.onclose(); x.remove(); }); };

  // ---------- icons (simple original SVG paths) ----------
  function ic(d) { return '<svg class="i" viewBox="0 0 24 24"><path d="' + d + '"/></svg>'; }
  var I = U.ic = {
    home: ic('M12 3 2 12h3v8h5v-5h4v5h5v-8h3z'), survey: ic('M9 2h6v2h4v18H5V4h4zm0 2v2h6V4zm-1.5 8.5 1-1 1.5 1.5 3.5-3.5 1 1-4.5 4.5zM8 16h8v2H8z'),
    list: ic('M3 5h2v2H3zm4 0h14v2H7zM3 11h2v2H3zm4 0h14v2H7zm-4 6h2v2H3zm4 0h14v2H7z'), games: ic('M7 7h10a5 5 0 0 1 5 5l1 4a2.5 2.5 0 0 1-4.3 2.2L16 16H8l-2.7 2.2A2.5 2.5 0 0 1 1 16l1-4a5 5 0 0 1 5-5zm0 3v2H5v2h2v2h2v-2h2v-2H9v-2zm9 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z'),
    trophy: ic('M6 2h12v2h4v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 15.9V19h4v3H7v-3h4v-3.1A6 6 0 0 1 6.6 12 5 5 0 0 1 2 7V4h4zm0 4H4v1a3 3 0 0 0 2 2.8zm14 0h-2v3.8A3 3 0 0 0 20 7z'),
    cart: ic('M1 2h3.3l1 2H22l-3.3 8.6a2 2 0 0 1-1.9 1.4H8.6l-.9 1.8V16H20v2H7a2 2 0 0 1-1.8-2.9l1.4-2.6L3 4H1zm6 17.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm10 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z'),
    wallet: ic('M3 6a3 3 0 0 1 3-3h12v3H6v1h15v14H6a3 3 0 0 1-3-3zm13 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'),
    chat: ic('M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 1-2z'), coins: ic('M12 2c5 0 9 1.6 9 3.5S17 9 12 9 3 7.4 3 5.5 7 2 12 2zM3 8.5C3 10.4 7 12 12 12s9-1.6 9-3.5V11c0 1.9-4 3.5-9 3.5S3 12.9 3 11zm0 5.5c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5v2.5c0 1.9-4 3.5-9 3.5s-9-1.6-9-3.5z'),
    check: ic('M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 5v11h14V8zm2.5 6 1.4-1.4 2.1 2.1 4.6-4.6 1.4 1.4-6 6z'),
    tag: ic('M2 12V3h9l11 11-9 9zm5-6.5A1.5 1.5 0 1 0 7 8.5a1.5 1.5 0 0 0 0-3z'), users: ic('M9 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM1 20c0-4 3.6-6 8-6s8 2 8 6v1H1zm17 1v-1c0-2-.8-3.6-2.2-4.8 3.9.1 7.2 1.8 7.2 4.8v1z'),
    help: ic('M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1 15h-2v2h2zm-1-12a4 4 0 0 0-4 4h2a2 2 0 1 1 3 1.7c-1.2.8-2 1.6-2 3.3h2c0-1 .4-1.4 1.3-2A4 4 0 0 0 12 5z'),
    user: ic('M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 12c5.5 0 10 2.5 10 5.5V22H2v-2.5C2 16.5 6.5 14 12 14z'), globe: ic('M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 2.1A8 8 0 0 0 4.1 11H8c.1-2.6.9-5 2.1-6.9zm2 0c1.2 1.9 2 4.3 2.1 6.9h3.8A8 8 0 0 0 13 4.1zM12 4.6C10.9 6.3 10.2 8.5 10 11h4c-.2-2.5-.9-4.7-2-6.4zM4.1 13A8 8 0 0 0 11 19.9 14 14 0 0 1 8 13zm5.9 0c.2 2.5.9 4.7 2 6.4 1.1-1.7 1.8-3.9 2-6.4zm6 0a14 14 0 0 1-3 6.9 8 8 0 0 0 6.9-6.9z'),
    bell: ic('M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6v-5a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1z'),
    out: ic('M10 17v-3H3v-4h7V7l5 5zM14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5v-2h5V5h-5z'), shield: ic('M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5z'),
    drop: ic('M12 2s7 7.6 7 13a7 7 0 0 1-14 0c0-5.4 7-13 7-13z'), gear: ic('M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.5 7.5 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.5 7.5 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.5 7.5 0 0 0 1.7 1L11 21h4l.4-2.9a7.5 7.5 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z'),
    link: ic('M10.6 13.4a1 1 0 0 0 1.4 0l4-4a3 3 0 0 0-4.2-4.2l-1.5 1.5 1.4 1.4 1.5-1.5a1 1 0 0 1 1.4 1.4l-4 4a1 1 0 0 0 0 1.4zm2.8-2.8a1 1 0 0 0-1.4 0l-4 4a3 3 0 0 0 4.2 4.2l1.5-1.5-1.4-1.4-1.5 1.5a1 1 0 0 1-1.4-1.4l4-4a1 1 0 0 0 0-1.4z'),
    chart: ic('M3 3h2v16h16v2H3zm4 10h3v5H7zm5-5h3v10h-3zm5 3h3v7h-3z'), ticket: ic('M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zm6 2v8h2V8z'), log: ic('M5 2h10l4 4v16H5zm9 1.5V7h3.5zM8 11h8v2H8zm0 4h8v2H8z')
  };
  var SVG = U.svg = { bell: I.bell, out: I.out, help: I.help, chat: I.chat, shield: I.shield, earn: I.coins, shop: I.cart, leaders: I.trophy, profile: I.user, home: I.home, survey: I.survey, drop: I.drop };

  // ---------- frame ----------
  var NAV = [['home', 'Home', I.home], ['surveys', 'Surveys', I.survey], ['offerwalls', 'Offerwalls', I.list], ['games', 'Play Games', I.games], ['contests', 'Contests', I.trophy], ['shop', 'Shop', I.cart], ['cashout', 'Cash Out', I.wallet], ['forum', 'Forum', I.chat]];
  var SIDE = [['earn', 'Earn Coins', I.coins], ['checkin', 'Daily Check-in', I.check], ['offerwalls', 'Offerwalls', I.list], ['promo', 'Promo Codes', I.tag], ['refer', 'Refer Friends', I.users], ['cashout', 'Withdraw Rewards', I.wallet], ['help', 'Help & Support', I.help]];
  var MNAV = [['home', 'Home', I.home], ['earn', 'Earn', I.coins], ['checkin', 'Check-in', I.check], ['shop', 'Shop', I.cart], ['account', 'Account', I.user]];
  U.home = /admin\.html$/.test(location.pathname) ? 'index.html' : '';
  function L(h) { return U.home + '#' + h; }
  U.L = L;
  U.frame = function (active) {
    var name = CFG.SITE_NAME || 'CashBlitz';
    U.$('#hdr').innerHTML = '<div class="hdr"><a class="logo" href="' + L('home') + '"><img src="images/logo.svg" alt="' + U.esc(name) + ' — Earning Made Easy"></a>' +
      '<div class="hstats"><span class="it only-user"><span class="bal-label">Balance:</span> <b><span data-u="balance">0</span> Coins</b></span><span class="sep only-user"></span>' +
      '<span class="it online">' + I.users + 'Online: <b id="hon">—</b></span><span class="sep"></span>' +
      '<span class="it only-guest">User: <a class="btn-user" href="#" data-auth="join">Guest / Login / Register</a></span>' +
      '<span class="it only-user umenu"><a href="' + L('account') + '" id="tav" title="My account"></a><span class="ib" id="bell" title="Notifications">' + I.bell + '<b class="hidden" id="bellc"></b></span>' +
      (U.me && U.me.role === 'admin' ? '<a class="ib" href="admin.html" title="Admin panel">' + I.shield + '</a>' : '') + '<span class="ib" id="logout" title="Logout">' + I.out + '</span></span></div></div>' +
      '<nav class="nav">' + NAV.map(function (n) { return '<a href="' + L(n[0]) + '" data-nav="' + n[0] + '">' + n[2] + n[1] + '</a>'; }).join('') + '</nav>' +
      '<div class="strip" id="strip"><div><span class="muted" style="padding:6px">Loading live earnings...</span></div></div>';
    var m = U.$('#mnav'); if (m) m.innerHTML = MNAV.map(function (n) { return '<a href="' + L(n[0]) + '" data-nav="' + n[0] + '">' + n[2] + n[1] + '</a>'; }).join('');
    var ls = U.$('#lside'); if (ls) ls.innerHTML = SIDE.map(function (n) { return '<a href="' + L(n[0]) + '" data-nav="' + n[0] + '">' + n[2] + n[1] + '</a>'; }).join('');
    U.$('#ftr').innerHTML = '<div class="foot"><a href="' + L('help/terms') + '">Terms</a> · <a href="' + L('help/privacy') + '">Privacy</a> · <a href="' + L('help/support') + '">Support</a> · <a href="' + L('proof') + '">Proof of Payments</a><br>&copy; ' + new Date().getFullYear() + ' ' + U.esc(name) + '. All rights reserved.' +
      (CB.isLive ? '' : '<br><b class="y">DEMO MODE</b> — data is saved in this browser only. <a href="#" id="reset-demo">Reset demo data</a>') + '</div>';
    var lo = U.$('#logout'); if (lo) lo.onclick = function () { CB.api('logout').catch(function () {}).then(function () { CB.token(''); location.href = 'index.html'; }); };
    U.$$('[data-auth]').forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    var rd = U.$('#reset-demo'); if (rd) rd.onclick = function (e) { e.preventDefault(); if (confirm('Wipe all demo data and start fresh?')) { CB.resetDemo(); location.href = 'index.html'; } };
    var bl = U.$('#bell'); if (bl) bl.onclick = toggleBell;
    U.nav(active); U.paint(); stats(); chat();
    if (U.me) CB.api('notifications').then(function (l) { U.notes = l; var seen = Number(localStorage.getItem('cb_seen') || 0), n = l.filter(function (x) { return x.date > seen; }).length; if (n) { U.$('#bellc').textContent = n; U.$('#bellc').classList.remove('hidden'); } }).catch(function () {});
  };
  U.nav = function (active) { U.$$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === active); }); };
  U.paint = function () {
    var u = U.me;
    document.body.classList.toggle('is-user', !!u);
    document.body.classList.toggle('is-admin', !!u && u.role === 'admin');
    if (!u) return;
    U.$$('[data-u=balance]').forEach(function (el) { el.textContent = U.c(u.balance); });
    var t = U.$('#tav'); if (t) t.innerHTML = U.av(u.username, u.level);
  };
  function toggleBell() {
    var old = U.$('.drop'); if (old) { old.remove(); return; }
    var l = U.notes || [], d = document.createElement('div'); d.className = 'drop';
    d.innerHTML = l.length ? l.map(function (n) { return '<div class="n"><b>' + U.esc(n.title) + '<span>' + U.ago(n.date) + '</span></b>' + U.esc(n.text) + '</div>'; }).join('') : '<div class="n">No notifications yet.</div>';
    U.$('.umenu').appendChild(d); d.onclick = function (ev) { ev.stopPropagation(); };
    try { localStorage.setItem('cb_seen', String(Date.now())); } catch (x) {}
    U.$('#bellc').classList.add('hidden');
  }
  document.addEventListener('click', function (e) { var d = U.$('.drop'); if (d && !e.target.closest('#bell')) d.remove(); });

  // ---------- stats, payouts, ticker ----------
  var PAYICON = { ltc: 'ltc', sol: 'sol', doge: 'doge', btc: 'btc', paypal: 'paypal', amazon: 'amazon', steam: 'steam', roblox: 'roblox', visa: 'visa' };
  U.payIcon = function (name) {
    var n = String(name || '').toLowerCase(), k = 'paypal';
    Object.keys(PAYICON).forEach(function (x) { if (n.indexOf(x === 'btc' ? 'bitcoin' : x === 'ltc' ? 'litecoin' : x === 'sol' ? 'solana' : x === 'doge' ? 'doge' : x) >= 0) k = x; });
    return 'images/pay-' + k + '.svg';
  };
  function stats() {
    CB.api('publicStats').then(function (st) {
      U.cpd = st.coinsPerDollar; U.stats = st;
      var on = U.$('#hon'); if (on) on.textContent = U.c(st.online);
      var sp = U.$('#strip');
      if (sp) { var chips = st.feed.map(function (f) { return '<div class="chip">' + U.av(f.username) + '<span><small>' + U.esc(f.what) + '</small><b>' + U.esc(f.username) + '</b></span><em>' + U.c(f.coins) + '</em></div>'; }).join('');
        sp.innerHTML = '<div>' + (chips ? chips + chips : '<span class="muted" style="padding:6px">No earnings yet today — be the first!</span>') + '</div>'; }
      var pi = U.$('#payicons'); if (pi) pi.innerHTML = st.rewards.slice(0, 10).map(function (r) { return '<img src="' + U.payIcon(r.name) + '" alt="' + U.esc(r.name) + '" title="' + U.esc(r.name) + '">'; }).join('');
      var pr = U.$('#payrows'); if (pr) pr.innerHTML = st.withdrawals.slice(0, 5).map(function (w) { return '<div><span><b>' + U.esc(w.username) + '</b> · ' + U.esc(w.rewardName.replace(/ \(.*\)| Gift Card| Cash/g, '')) + '</span><em>$' + w.usd.toFixed(2) + '</em></div>'; }).join('');
      var tk = U.$('#ticker');
      if (tk) {
        var items = st.withdrawals.map(function (w) { return '<span><img src="' + U.payIcon(w.rewardName) + '" alt=""><b>' + U.esc(w.username) + '</b> withdrew <em>$' + w.usd.toFixed(2) + '</em> ' + U.esc(w.rewardName.replace(/ \(.*\)| Gift Card| Cash/g, '')) + '</span>'; })
          .concat(st.feed.slice(0, 10).map(function (f) { return '<span><b>' + U.esc(f.username) + '</b> earned <em>' + U.c(f.coins) + ' coins</em> on ' + U.esc(f.what) + '</span>'; }));
        tk.innerHTML = items.join(' • ') || '<span>Be the first to cash out today!</span>';
      }
      if (U.onStats) U.onStats(st);
    }).catch(function (e) {
      var b = document.createElement('p'); b.className = 'msg err'; b.style.marginTop = '10px'; b.innerHTML = '<b>Backend error:</b> ' + U.esc(e.message); U.$('#hdr').appendChild(b);
    });
  }

  // ---------- community chat ----------
  var chatIds = '', chatTab = 'chat';
  var RULES = ['Be respectful — no harassment, hate or threats.', 'No begging for coins or referrals.', 'No spam, flooding or advertising other sites.', 'No sharing personal info (yours or anyone else\'s).', 'English only in the main chat.', 'Staff decisions are final. Breaking rules = mute or ban.'];
  function chat() {
    var c = U.$('#chatbox'); if (!c) return;
    c.innerHTML = '<div class="ctabs"><button type="button" data-ct="chat" class="on">' + I.chat + 'Chat</button><button type="button" data-ct="rules">Rules</button><button type="button" data-ct="support">' + I.help + 'Support</button></div>' +
      '<div class="chat" id="chat"><span class="muted">Loading...</span></div>' +
      (U.me ? '<form class="chatf" id="chatf"><input type="text" maxlength="200" placeholder="Type message here..." aria-label="Chat message"><button class="btn btn-k" type="submit">Send</button></form>'
        : '<div class="chatf" id="chatf"><a class="btn btn-g btn-blk" href="#" data-auth="login">Login to chat</a></div>');
    U.$$('[data-ct]', c).forEach(function (b) { b.onclick = function () { chatTab = b.getAttribute('data-ct'); U.$$('[data-ct]', c).forEach(function (x) { x.classList.toggle('on', x === b); }); drawTab(); }; });
    var la = U.$('[data-auth]', c); if (la) la.onclick = function (e) { e.preventDefault(); U.authModal('login'); };
    var f = U.$('form#chatf'); if (f) f.onsubmit = function (e) {
      e.preventDefault(); var i = U.$('input', f); if (!i.value.trim()) return;
      CB.api('chatSend', { message: i.value }).then(function (l) { i.value = ''; drawChat(l, true); }).catch(U.err);
    };
    drawTab(); setInterval(function () { if (!document.hidden && chatTab === 'chat') loadChat(); }, 15000);
  }
  function drawTab() {
    var box = U.$('#chat'); U.$('#chatf').classList.toggle('hidden', chatTab !== 'chat');
    if (chatTab === 'chat') { chatIds = ''; box.innerHTML = '<span class="muted">Loading...</span>'; loadChat(true); return; }
    if (chatTab === 'rules') { box.innerHTML = '<div class="cm"><div class="bub" style="width:100%"><b>Chat Rules</b><ol style="margin:4px 0 0;padding-left:18px">' + RULES.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ol></div></div>'; return; }
    box.innerHTML = '<form class="f" id="csf"><b style="color:var(--head)">Contact Support</b><input type="text" name="name" placeholder="Your name" required value="' + U.esc(U.me ? U.me.username : '') + '"><input type="email" name="email" placeholder="Email" required value="' + U.esc(U.me ? U.me.email : '') + '">' +
      '<select name="subject"><option>Missing coins</option><option>Withdrawal question</option><option>Account / login</option><option>Report a user</option><option>Other</option></select><textarea name="message" rows="4" placeholder="How can we help?" required></textarea>' +
      '<button class="btn btn-g" type="submit">Send</button><p class="msg hidden"></p><span class="muted">Missing offer coins? Contact the offerwall\'s support from inside the wall first.</span></form>';
    U.$('#csf').onsubmit = function (e) {
      e.preventDefault(); var f = this, b = U.$('button', f), m = U.$('.msg', f); U.busy(b, true);
      CB.api('contact', U.fd(f)).then(function () { U.busy(b, false); f.message.value = ''; U.say(m, 'Sent! We reply by email within 24h.', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
  }
  function loadChat(force) { CB.api('chatList').then(function (l) { if (chatTab === 'chat') drawChat(l, force); }).catch(function () {}); }
  function drawChat(l, force) {
    var ids = l.map(function (m) { return m.id; }).join(); if (ids === chatIds && !force) return; chatIds = ids;
    var box = U.$('#chat'); if (!box) return; var atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    box.innerHTML = l.map(function (m) {
      return '<div class="cm">' + U.av(m.username) + '<div class="bub"><b>' + (m.level && !m.admin ? U.lvl(m.level) + ' ' : '') + U.esc(m.username) + (m.admin ? ' <span class="role">Owner</span>' : '') + '</b>' + U.esc(m.message) + '</div></div>';
    }).join('') || '<span class="muted">No messages yet. Say hi!</span>';
    if (atBottom || force) box.scrollTop = box.scrollHeight;
  }

  // ---------- login / sign up modal ----------
  function ref() { try { return localStorage.getItem('cb_ref') || ''; } catch (e) { return ''; } }
  try { var rf = U.qs('ref'); if (rf) localStorage.setItem('cb_ref', rf); } catch (e) {}
  U.authModal = function (tab) {
    U.closeModal();
    var m = U.modal('<div class="tabs wide" style="margin-bottom:12px"><button type="button" data-t="join">Sign Up</button><button type="button" data-t="login">Login</button></div>' +
      '<form class="f" id="f-join"><label>Username<input type="text" name="username" required maxlength="20" autocomplete="username"></label><label>Email<input type="email" name="email" required autocomplete="email"></label>' +
      '<div class="g2"><label>Password<input type="password" name="password" required minlength="6" autocomplete="new-password"></label><label>Repeat<input type="password" name="password2" required autocomplete="new-password"></label></div>' +
      '<label class="ck"><input type="checkbox" name="agree"> I am 16+ and accept the <a href="' + U.home + '#help/terms" target="_blank">Terms</a></label>' + (ref() ? '<span class="muted">Referred by <b>' + U.esc(ref()) + '</b></span>' : '') +
      '<p class="msg hidden"></p><button class="btn btn-g btn-lg btn-blk" type="submit">Create Free Account</button></form>' +
      '<form class="f hidden" id="f-login"><label>Username or email<input type="text" name="username" required autocomplete="username"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label>' +
      '<p class="msg hidden"></p><button class="btn btn-k btn-lg btn-blk" type="submit">Login</button>' + (CB.isLive ? '' : '<p class="muted">Demo: cashking88 / demo123 · admin / admin123</p>') + '</form>');
    function show(t) { U.$$('[data-t]', m).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); }); U.$('#f-join', m).classList.toggle('hidden', t !== 'join'); U.$('#f-login', m).classList.toggle('hidden', t !== 'login'); }
    U.$$('[data-t]', m).forEach(function (b) { b.onclick = function () { show(b.getAttribute('data-t')); }; });
    show(tab || 'join');
    function done(r) { CB.token(r.token); location.href = 'index.html#home'; location.reload(); }
    U.$('#f-join', m).onsubmit = function (e) {
      e.preventDefault(); var d = U.fd(this), b = U.$('button', this), msg = U.$('.msg', this);
      if (d.password !== d.password2) return U.say(msg, 'Passwords don\'t match.');
      if (!d.agree) return U.say(msg, 'Please accept the Terms of Service.');
      U.busy(b, true); CB.api('register', { username: d.username, email: d.email, password: d.password, ref: ref() }).then(done).catch(function (x) { U.busy(b, false); U.say(msg, x.message); });
    };
    U.$('#f-login', m).onsubmit = function (e) {
      e.preventDefault(); var d = U.fd(this), b = U.$('button', this), msg = U.$('.msg', this);
      U.busy(b, true); CB.api('login', d).then(done).catch(function (x) { U.busy(b, false); U.say(msg, x.message); });
    };
  };

  /* Loads the logged-in member (if any). need: '' | 'admin' */
  U.boot = function (need, active) {
    function go() { U.frame(active); return U.me; }
    if (!CB.token()) { if (need) { if (need !== 'admin') location.href = 'index.html'; return Promise.reject(new Error('login')); } return Promise.resolve(go()); }
    return CB.api('me').then(function (r) {
      U.me = r.user; U.meData = r; U.cpd = r.coinsPerDollar;
      if (need === 'admin' && r.user.role !== 'admin') throw new Error('admin');
      return go();
    }).catch(function (e) {
      if (e.message === 'admin') throw e;
      if (/log in|suspended/i.test(e.message)) CB.token('');
      U.me = null;
      if (need) { if (need !== 'admin') location.href = 'index.html'; throw e; }
      return go();
    });
  };
  U.refreshMe = function () { return CB.api('me').then(function (r) { U.me = r.user; U.meData = r; U.paint(); return r.user; }); };
})();
