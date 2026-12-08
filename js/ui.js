/* CashBlitz shared UI: helpers + classic 2011 frame (header, tabs, side columns, shoutbox, notifications, login modal) */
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
  U.lvl = function (n, admin) { return admin ? '<span class="role">Admin</span>' : '<span class="lv">' + n + '</span>'; };
  var COLORS = ['#4fa51a', '#1667b8', '#7b3fb8', '#e0700b', '#c0261b', '#0f9d8a', '#b8337a', '#5b7fa8'];
  U.av = function (name, level, cls) {
    name = String(name || '?'); var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
    return '<span class="av ' + (cls || '') + '" style="background:' + COLORS[h % COLORS.length] + '">' + U.esc(name.charAt(0)) + (level ? '<i>' + level + '</i>' : '') + '</span>';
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

  var SVG = {
    help: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2v2zm2.1-7.7-.9.9C13.4 13 13 13.5 13 15h-2v-.5c0-1.1.4-2.1 1.2-2.8l1.2-1.3A2 2 0 1 0 10 9H8a4 4 0 1 1 7.1 2.3z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2z"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 17v-3H3v-4h7V7l5 5-5 5zm4-14h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5v-2h5V5h-5V3z"/></svg>',
    earn: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm.7 2.5h-1.4v.9c-1.1.2-1.9 1-1.9 2 0 1.2 1 1.7 2.1 2 .9.2 1.2.4 1.2.8s-.4.7-1 .7c-.7 0-1.1-.3-1.2-.9H9.2c.1 1.1.9 1.8 2.1 2v.9h1.4v-.9c1.2-.2 2-1 2-2.1 0-1.3-1.1-1.7-2.1-2-.9-.2-1.2-.4-1.2-.7 0-.4.3-.7.9-.7.5 0 .9.3 1 .8h1.3c-.1-1-.8-1.7-1.9-1.9v-.9zM1 15h4l3.5 1.3H13a1.5 1.5 0 0 1 0 3H9v1h4.3l6.6-3.6a1.6 1.6 0 0 1 2.1 2.3L15 23H8l-3-1.5H1V15z"/></svg>',
    shop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M1 2h3.3l1 2H22l-3.3 8.6a2 2 0 0 1-1.9 1.4H8.6l-.9 1.8V16H20v2H7a2 2 0 0 1-1.8-2.9l1.4-2.6L3 4H1V2zm6 17.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm10 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
    leaders: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 2h12v2h4v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 15.9V19h4v3H7v-3h4v-3.1A6 6 0 0 1 6.6 12 5 5 0 0 1 2 7V4h4V2zm0 4H4v1a3 3 0 0 0 2 2.8V6zm14 0h-2v3.8A3 3 0 0 0 20 7V6z"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 12c5.5 0 10 2.5 10 5.5V22H2v-2.5C2 16.5 6.5 14 12 14z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1 12h3v9h6v-6h4v6h6v-9h3L12 3z"/></svg>',
    survey: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 2h6a1 1 0 0 1 1 1v1h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V3a1 1 0 0 1 1-1zm0 2v2h6V4H9zm-1.5 7.5 1.1-1.1 1.4 1.4 3-3 1.1 1.1-4.1 4.1-2.5-2.5zM7 16h10v2H7v-2z"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s7 7.6 7 13a7 7 0 0 1-14 0c0-5.4 7-13 7-13z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3z"/></svg>'
  };
  U.svg = SVG;

  // ---------- classic 2011 frame ----------
  var TABS = [['home', 'Home'], ['earn', 'Earn Cash'], ['offerwalls', 'Offerwalls'], ['surveys', 'Daily Surveys'], ['leaders', 'Contests'], ['help', 'Help'], ['shop', 'Cash Out']];
  var MNAV = [['home', 'Home', SVG.home], ['earn', 'Earn', SVG.earn], ['shop', 'Cash Out', SVG.shop], ['leaders', 'Contests', SVG.leaders], ['profile', 'Profile', SVG.profile]];
  var SIDE = [['home', 'Home', SVG.home], ['earn', 'Earn Cash', SVG.earn], ['surveys', 'Daily Surveys', SVG.survey], ['leaders', 'Contests', SVG.leaders], ['profile', 'My Account', SVG.profile], ['shop', 'Cash Out', SVG.shop], ['help', 'Help & FAQ', SVG.help]];
  U.home = location.pathname.match(/admin\.html$/) ? 'index.html' : '';
  function L(h) { return U.home + '#' + h; }
  U.frame = function (active) {
    var name = (CFG.SITE_NAME || 'CashBlitz'), admin = document.body.classList.contains('page-admin');
    U.$('#hdr').innerHTML = '<div class="hdr"><a class="logo" href="' + L('home') + '" title="' + U.esc(name) + '"><img class="lg-full" src="images/logo.svg" alt="' + U.esc(name) + ' — Earning Made Fast &amp; Fun!"></a>' +
      '<div class="hright"><div class="welcome only-guest">Welcome, <b>Guest</b>! [<a href="#" data-auth="login">Login</a>] [<a href="#" data-auth="join">Register</a>]</div>' +
      '<div class="welcome only-user">Welcome, <b data-u="username"></b>! [<a href="' + L('profile') + '">My Account</a>]' + (U.me && U.me.role === 'admin' ? ' [<a href="admin.html">Admin</a>]' : '') + ' [<a href="#" id="logout">Logout</a>]</div>' +
      '<a class="btn btn-signup only-guest" href="#" data-auth="join">FREE SIGN UP</a>' +
      '<div class="wallet only-user"><span id="tav"></span><a class="coins" href="' + L('shop') + '" title="Your balance — click to cash out"><img src="images/logo-coin.svg" alt=""><span data-u="balance">0</span> pts</a>' +
      '<span class="ib" id="bell" title="Notifications">' + SVG.bell + '<b class="hidden" id="bellc"></b></span></div></div></div>' +
      '<nav class="tabsbar">' + TABS.map(function (t) { return '<a href="' + L(t[0]) + '" data-nav="' + t[0] + '">' + t[1] + '</a>'; }).join('') + '<span class="sp"></span>' + (U.me && U.me.role === 'admin' ? '<a href="admin.html" data-nav="admin">Admin</a>' : '') + '</nav>';
    var m = U.$('#mnav'); if (m) m.innerHTML = MNAV.map(function (n) { return '<a href="' + L(n[0]) + '" data-nav="' + n[0] + '">' + n[2] + n[1] + '</a>'; }).join('');
    U.$('#ftr').innerHTML = '<div class="foot2"><div class="chips" id="fchips"><span>PayPal</span><span>Bitcoin</span><span>Litecoin</span><span>Amazon</span><span>Steam</span></div>' +
      '<div><a href="' + L('help/terms') + '">Terms</a> · <a href="' + L('help/privacy') + '">Privacy</a> · <a href="' + L('help/support') + '">Contact</a><br>Copyright &copy; 2011 ' + U.esc(name) + '.com — Best viewed in Firefox 4 at 1024&times;768' +
      (CB.isLive ? '' : '<br><b class="y">DEMO MODE</b> — data is saved in this browser only. <a href="#" id="reset-demo">Reset demo data</a>') + '</div>' +
      '<div class="badges"><img src="images/badge-secure.svg" alt="Secure"><img src="images/badge-paying.svg" alt="Paying"></div></div>';
    var lo = U.$('#logout'); if (lo) lo.onclick = function (e) { e.preventDefault(); CB.api('logout').catch(function () {}).then(function () { CB.token(''); location.href = 'index.html'; }); };
    U.$$('[data-auth]').forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    var rd = U.$('#reset-demo'); if (rd) rd.onclick = function (e) { e.preventDefault(); if (confirm('Wipe all demo data and start fresh?')) { CB.resetDemo(); location.href = 'index.html'; } };
    U.$('#bell').onclick = toggleBell;
    if (!admin) { leftCol(); rightCol(); }
    U.nav(active); U.paint(); stats();
    if (U.me) CB.api('notifications').then(function (l) { U.notes = l; var seen = Number(localStorage.getItem('cb_seen') || 0), n = l.filter(function (x) { return x.date > seen; }).length; if (n) { U.$('#bellc').textContent = n; U.$('#bellc').classList.remove('hidden'); } }).catch(function () {});
  };
  U.nav = function (active) { U.$$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === active); }); };
  U.paint = function () {
    var u = U.me;
    document.body.classList.toggle('is-user', !!u);
    document.body.classList.toggle('is-admin', !!u && u.role === 'admin');
    if (!u) return;
    U.$$('[data-u=balance]').forEach(function (el) { el.textContent = U.c(u.balance); });
    U.$$('[data-u=username]').forEach(function (el) { el.textContent = u.username; });
    var t = U.$('#tav'); if (t) t.innerHTML = '<a href="' + L('profile') + '" title="Level ' + u.level + '">' + U.av(u.username, u.level) + '</a>';
    var f = U.$('#sfaucet'); if (f) f.innerHTML = faucetLine();
  };
  function toggleBell(e) {
    var old = U.$('.drop'); if (old) { old.remove(); return; }
    var l = U.notes || [];
    var d = document.createElement('div'); d.className = 'drop';
    d.innerHTML = l.length ? l.map(function (n) { return '<div class="n"><b>' + U.esc(n.title) + '<span>' + U.ago(n.date) + '</span></b>' + U.esc(n.text) + '</div>'; }).join('') : '<div class="n">No notifications yet.</div>';
    U.$('#bell').appendChild(d); d.onclick = function (ev) { ev.stopPropagation(); };
    try { localStorage.setItem('cb_seen', String(Date.now())); } catch (x) {}
    U.$('#bellc').classList.add('hidden');
  }
  document.addEventListener('click', function (e) { var d = U.$('.drop'); if (d && !e.target.closest('#bell')) d.remove(); });

  // ---------- left column ----------
  function faucetLine() {
    var u = U.me;
    if (!u) return '<a href="#" data-auth="join">' + SVG.drop + ' Sign up to claim free pts</a>';
    var left = u.faucetReadyAt - Date.now();
    return left > 0 ? '<span>' + SVG.drop + ' Next claim in ' + U.dur(left).replace(/ \d+s$/, '') + '</span>' : '<a href="' + L('earn/faucet') + '">' + SVG.drop + ' Click to Claim <b class="g">' + U.c(u.faucetAmount) + ' Pts</b></a>';
  }
  function leftCol() {
    var c = U.$('#lcol'); if (!c) return;
    c.innerHTML = '<div class="sb"><h4>Member Navigation</h4><ul>' + SIDE.map(function (n) { return '<li><a href="' + L(n[0]) + '" data-nav="' + n[0] + '">' + n[2] + n[1] + '</a></li>'; }).join('') + '</ul></div>' +
      '<div class="sb"><h4>Daily Faucet' + (U.me ? ' (' + U.c(U.me.faucetAmount) + ' Pts)' : '') + '</h4><ul><li id="sfaucet">' + faucetLine() + '</li></ul></div>' +
      '<div class="sb"><h4>Top 10 Earners <a href="' + L('leaders/weekly') + '">week</a></h4><ul id="stop"><li><span class="muted">Loading...</span></li></ul></div>' +
      '<div class="sb"><h4>Recent Cashouts</h4><ul id="scash"><li><span class="muted">Loading...</span></li></ul><div class="paychips" id="spay"></div></div>';
    U.$$('[data-auth]', c).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal('join'); }; });
    setInterval(function () { var f = U.$('#sfaucet'); if (f && U.me) f.innerHTML = faucetLine(); }, 30000);
    CB.api('leaderboard', { period: 'weekly' }).then(function (lb) {
      U.$('#stop').innerHTML = lb.rows.slice(0, 10).map(function (r) { return '<li><span><span class="rk2">' + r.rank + '.</span>' + U.esc(r.username) + '<em>' + U.c(r.coins) + '</em></span></li>'; }).join('') || '<li><span class="muted">No earners yet this week.</span></li>';
    }).catch(function () {});
  }
  function stats() {
    CB.api('publicStats').then(function (st) {
      U.cpd = st.coinsPerDollar; U.stats = st;
      var cash = U.$('#scash'); if (cash) cash.innerHTML = st.withdrawals.slice(0, 6).map(function (w) { return '<li><span><b class="y">' + U.esc(w.username) + '</b>&nbsp;$' + w.usd.toFixed(2) + ' <span class="muted">' + U.esc(w.rewardName.replace(/ \(.*\)| Gift Card| Cash/g, '')) + '</span></span></li>'; }).join('') || '<li><span class="muted">No cashouts yet.</span></li>';
      var pay = U.$('#spay'); if (pay) pay.innerHTML = st.rewards.slice(0, 6).map(function (r) { return '<span class="paychip" style="color:' + U.esc(r.color) + '">' + U.esc(r.name.replace(/ \(.*\)| Gift Card| Cash/g, '')) + '</span>'; }).join('');
      var fc = U.$('#fchips'); if (fc && st.rewards.length) fc.innerHTML = st.rewards.map(function (r) { return '<span>' + U.esc(r.name.replace(/ \(.*\)| Gift Card| Cash/g, '')) + '</span>'; }).join('');
      var fd = U.$('#sfeed'); if (fd) fd.innerHTML = st.feed.map(function (f) { return '<div><b>' + U.esc(f.what) + ':</b> ' + U.esc(f.username) + ' earned <em>' + U.c(f.coins) + ' pts</em> <span class="muted">' + U.ago(f.date) + '</span></div>'; }).join('') || '<div class="muted">No completions yet today.</div>';
      if (U.onStats) U.onStats(st);
    }).catch(function (e) {
      var v = U.$('#hdr'); var b = document.createElement('p'); b.className = 'msg err'; b.style.margin = '6px 0'; b.innerHTML = '<b>Backend error:</b> ' + U.esc(e.message); v.appendChild(b);
    });
  }

  // ---------- right column: shoutbox + live offers ----------
  var chatIds = '';
  var RULES = 'Be nice · no begging, spam or ads · no personal info · English only. Breaking rules = mute/ban.';
  function rightCol() {
    var c = U.$('#rcol'); if (!c) return;
    c.innerHTML = '<div class="sb"><h4>Live Shoutbox <a href="#" id="rules">rules</a></h4><div class="shout" id="shout"><span class="muted">Loading...</span></div>' +
      (U.me ? '<form class="shoutf" id="shoutf"><input type="text" maxlength="200" placeholder="Say something..." aria-label="Shout message"><button class="btn btn-g btn-xs" type="submit">Send</button></form>'
        : '<div class="shoutf"><a class="btn btn-g btn-xs btn-blk" href="#" data-auth="login">Login to shout</a></div>') + '</div>' +
      '<div class="sb"><h4>Live Offers Completed</h4><div class="feedbox" id="sfeed"><div class="muted">Loading...</div></div><div class="sbfoot"><a href="' + L('earn') + '">Show me offers &raquo;</a></div></div>';
    U.$('#rules').onclick = function (e) { e.preventDefault(); alert('Shoutbox rules: ' + RULES); };
    var la = U.$('[data-auth]', c); if (la) la.onclick = function (e) { e.preventDefault(); U.authModal('login'); };
    var f = U.$('#shoutf'); if (f) f.onsubmit = function (e) {
      e.preventDefault(); var i = U.$('input', f); if (!i.value.trim()) return;
      CB.api('chatSend', { message: i.value }).then(function (l) { i.value = ''; drawChat(l, true); }).catch(U.err);
    };
    loadChat(true);
    setInterval(function () { if (!document.hidden) loadChat(); }, 15000);
  }
  function loadChat(force) { CB.api('chatList').then(function (l) { drawChat(l, force); }).catch(function () {}); }
  function drawChat(l, force) {
    var ids = l.map(function (m) { return m.id; }).join(); if (ids === chatIds && !force) return; chatIds = ids;
    var box = U.$('#shout'); if (!box) return; var atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 50;
    box.innerHTML = l.map(function (m) {
      return '<div class="m">' + (m.admin ? '<span class="role">Admin</span> ' : U.lvl(m.level)) + '<b class="' + (m.admin ? 'adm' : '') + '">' + U.esc(m.username) + ':</b> ' + U.esc(m.message) +
        (U.me && U.me.role === 'admin' ? '<span class="x" data-del="' + U.esc(m.id) + '" title="Delete">&times;</span>' : '') + '</div>';
    }).join('') || '<span class="muted">No shouts yet. Say hi!</span>';
    U.$$('[data-del]', box).forEach(function (x) { x.onclick = function () { CB.api('adminDeleteChat', { id: x.getAttribute('data-del') }).then(function (l2) { drawChat(l2, true); }).catch(U.err); }; });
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
    function done(r) { CB.token(r.token); location.href = 'index.html#earn'; location.reload(); }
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
    if (!CB.token()) { if (need) { location.href = 'index.html'; return Promise.reject(new Error('login')); } return Promise.resolve(go()); }
    return CB.api('me').then(function (r) {
      U.me = r.user; U.meData = r; U.cpd = r.coinsPerDollar;
      if (need === 'admin' && r.user.role !== 'admin') { location.href = 'index.html'; throw new Error('admin'); }
      return go();
    }).catch(function (e) {
      if (e.message === 'admin') throw e;
      if (/log in|suspended/i.test(e.message)) CB.token('');
      U.me = null;
      if (need) { location.href = 'index.html'; throw e; }
      return go();
    });
  };
  U.refreshMe = function () { return CB.api('me').then(function (r) { U.me = r.user; U.meData = r; U.paint(); return r.user; }); };
})();
