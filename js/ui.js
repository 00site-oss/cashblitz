/* CashBlitz shared UI helpers + page frame (header, nav, ticker, footer) */
(function () {
  var U = CB.ui = {};
  var CFG = window.CB_CONFIG || {};
  U.cpd = 1000; U.me = null;

  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.c = function (n) { n = Number(n || 0); var a = Math.abs(n), s = a % 1 ? a.toFixed(2).replace(/0$/, '') : String(Math.round(a)); return (n < 0 ? '−' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  U.usd = function (n) { return '$' + (Number(n || 0) / U.cpd).toFixed(2); };
  U.coin = function (n, cls) { return '<span class="' + (cls || (Number(n) < 0 ? 'neg' : 'pos')) + '">' + (Number(n) > 0 && !cls ? '+' : '') + U.c(n) + '</span>'; };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  U.date = function (t) { if (!t) return '—'; var d = new Date(Number(t)); return pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + '/' + String(d.getFullYear()).slice(2); };
  U.dt = function (t) { if (!t) return '—'; var d = new Date(Number(t)), h = d.getHours(); return U.date(t) + ' ' + ((h % 12) || 12) + ':' + pad(d.getMinutes()) + (h < 12 ? 'am' : 'pm'); };
  U.ago = function (t) { var s = Math.max(0, (Date.now() - Number(t)) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
  U.dur = function (ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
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
  U.lvl = function (n, admin) { return admin ? '<span class="lvl adm">ADMIN</span>' : '<span class="lvl">LV ' + n + '</span>'; };
  U.siteBase = function () { var s = U.meData && U.meData.siteUrl; return (s || location.href.replace(/[^\/]*([?#].*)?$/, '')).replace(/\/?$/, '/'); };

  // ---------- frame ----------
  var NAV_USER = [['app.html#earn', 'Earn'], ['app.html#faucet', 'Faucet'], ['app.html#rewards', 'Rewards'], ['app.html#leaderboard', 'Leaderboard'], ['app.html#referrals', 'Referrals'], ['app.html#history', 'History'], ['app.html#account', 'Account']];
  var NAV_GUEST = [['index.html', 'Home'], ['index.html#how', 'How It Works'], ['index.html#rewards', 'Rewards'], ['app.html#leaderboard', 'Leaderboard'], ['help.html', 'Help & FAQ']];
  U.frame = function (active) {
    var name = (CFG.SITE_NAME || 'CashBlitz'), a = name.slice(0, 4), b = name.slice(4);
    var hdr = '<div class="top"><span class="only-guest">Welcome, <b>Guest</b>! <a href="index.html#join">Sign up FREE</a> and get bonus coins!</span>' +
      '<span class="only-user">Logged in as <b data-u="username"></b> · <span data-u="online"></span></span>' +
      '<span><a href="help.html">FAQ</a> · <a href="help.html#contact">Support</a><span class="only-admin"> · <a href="admin.html">Admin Panel</a></span><span class="only-user"> · <a href="#" data-logout>Logout</a></span></span></div>' +
      '<div class="header"><a class="logo" href="' + (U.me ? 'app.html' : 'index.html') + '"><img src="images/logo-coin.svg" alt=""><div><b>' + U.esc(a) + '<span>' + U.esc(b) + '</span><small>.com</small></b><i>Play games, do tasks, get paid in crypto &amp; gift cards!</i></div></a>' +
      '<div class="wallet only-user"><span data-u="lvl"></span><span class="coins"><img src="images/logo-coin.svg" alt=""><span data-u="balance">0</span> <small data-u="usd"></small></span><a class="btn btn-o" href="app.html#rewards">Withdraw</a></div>' +
      '<div class="wallet only-guest"><a class="btn btn-k" href="index.html#login">Login</a><a class="btn btn-g" href="index.html#join">Sign Up Free!</a></div></div>' +
      '<nav class="nav">' + (U.me ? NAV_USER : NAV_GUEST).map(function (n) { return '<a href="' + n[0] + '"' + (n[1].toLowerCase() === active ? ' class="on"' : '') + ' data-nav="' + n[1].toLowerCase() + '">' + n[1] + '</a>'; }).join('') +
      '<span class="sp"></span>' + (U.me && U.me.role === 'admin' ? '<a href="admin.html"' + (active === 'admin' ? ' class="on"' : '') + '>Admin</a>' : '') + '</nav>' +
      '<div class="ticker"><div id="ticker">Loading live earnings...</div></div>';
    var ftr = '<div class="footer"><a href="index.html">Home</a> | <a href="help.html#faq">FAQ</a> | <a href="help.html#terms">Terms</a> | <a href="help.html#privacy">Privacy</a> | <a href="help.html#contact">Contact</a><br>' +
      '&copy; 2011 ' + U.esc(name) + '.com — All Rights Reserved. Best viewed in Firefox 4 or IE8 at 1024&times;768.' + (CB.isLive ? '' : '<br><b style="color:#ffcb2e">DEMO MODE</b> — data is saved in this browser only. <a href="#" id="reset-demo">Reset demo data</a>') + '</div>';
    U.$('#hdr').innerHTML = hdr; U.$('#ftr').innerHTML = ftr;
    U.$$('[data-logout]').forEach(function (l) { l.onclick = function (e) { e.preventDefault(); CB.api('logout').catch(function () {}).then(function () { CB.token(''); location.href = 'index.html'; }); }; });
    var rd = U.$('#reset-demo'); if (rd) rd.onclick = function (e) { e.preventDefault(); if (confirm('Wipe all demo data and start fresh?')) { CB.resetDemo(); location.href = 'index.html'; } };
    U.paint();
    CB.api('publicStats').then(function (s) {
      U.cpd = s.coinsPerDollar; U.stats = s;
      U.$('#ticker').innerHTML = s.feed.length ? s.feed.map(function (f) { return '<span>&#9733; <b>' + U.esc(f.username) + '</b> earned <b>' + U.c(f.coins) + '</b> coins on ' + U.esc(f.what) + ' · ' + U.ago(f.date) + '</span>'; }).join('') : '<span>Be the first to earn today!</span>';
      U.paint();
    }).catch(function (e) {
      var b = document.createElement('p'); b.className = 'msg err'; b.style.margin = '8px';
      b.innerHTML = '<b>Backend error:</b> ' + U.esc(e.message);
      U.$('#hdr').appendChild(b); U.$('#ticker').textContent = '';
    });
  };
  U.paint = function () {
    var u = U.me;
    document.body.classList.toggle('is-user', !!u);
    document.body.classList.toggle('is-admin', !!u && u.role === 'admin');
    if (!u) return;
    var v = { username: U.esc(u.username), balance: U.c(u.balance), usd: '(' + U.usd(u.balance) + ')', lvl: U.lvl(u.level), online: 'Level ' + u.level + ' · ' + u.levelPct + '% to next' };
    U.$$('[data-u]').forEach(function (el) { var k = el.getAttribute('data-u'); if (v[k] != null) el.innerHTML = v[k]; });
  };
  /* Loads the logged-in member (if any). need: 'user' | 'admin' | '' */
  U.boot = function (need, active) {
    function go() { U.frame(active); return U.me; }
    if (!CB.token()) { if (need) { location.href = 'index.html#login'; return Promise.reject(new Error('login')); } return Promise.resolve(go()); }
    return CB.api('me').then(function (r) {
      U.me = r.user; U.meData = r; U.cpd = r.coinsPerDollar;
      if (need === 'admin' && r.user.role !== 'admin') { location.href = 'app.html'; throw new Error('admin'); }
      return go();
    }).catch(function (e) {
      if (e.message === 'admin') throw e;
      CB.token(''); U.me = null;
      if (need) { location.href = 'index.html#login'; throw e; }
      return go();
    });
  };
  U.refreshMe = function () { return CB.api('me').then(function (r) { U.me = r.user; U.meData = r; U.paint(); return r.user; }); };
})();
