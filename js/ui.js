/* CashBlitz shared UI: helpers + GrindBux-style frame (top icon bar, live strip, chat column, notifications, login modal) */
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
    shield: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3z"/></svg>'
  };
  U.svg = SVG;

  // ---------- frame ----------
  var NAV = [['earn', 'Earn', SVG.earn], ['shop', 'Shop', SVG.shop], ['leaders', 'Leaders', SVG.leaders], ['profile', 'Profile', SVG.profile], ['help', 'Help', SVG.help]];
  U.home = location.pathname.match(/admin\.html$/) ? 'index.html' : '';
  U.frame = function (active) {
    var name = (CFG.SITE_NAME || 'CashBlitz'), a = name.slice(0, 4), b = name.slice(4);
    U.$('#hdr').innerHTML = '<div class="topbar"><a class="logo" href="' + (U.home || '#home') + '" title="' + U.esc(name) + '"><img class="lg-full" src="images/logo.svg" alt="' + U.esc(name) + '"><img class="lg-icon" src="images/logo-icon.svg" alt="' + U.esc(name) + '"></a>' +
      '<nav class="icons">' + NAV.map(function (n) { return '<a href="' + U.home + '#' + n[0] + '" data-nav="' + n[0] + '">' + n[2] + n[1] + '</a>'; }).join('') +
      '<a href="#" class="chattoggle" id="chattog">' + SVG.chat + 'Chat</a>' + (U.me && U.me.role === 'admin' ? '<a href="admin.html" data-nav="admin">' + SVG.shield + 'Admin</a>' : '') + '</nav>' +
      '<div class="right only-user"><span id="tav"></span><a class="coins" href="' + U.home + '#shop" title="Balance"><img src="images/logo-coin.svg" alt=""><span data-u="balance">0</span></a>' +
      '<span class="ib" id="bell" title="Notifications">' + SVG.bell + '<b class="hidden" id="bellc"></b></span><span class="ib" id="logout" title="Logout">' + SVG.out + '</span></div>' +
      '<div class="right only-guest"><a class="btn btn-k" href="#" data-auth="login">Login</a><a class="btn btn-g" href="#" data-auth="join">Sign Up</a></div></div>';
    U.$('#ftr').innerHTML = '<a href="' + U.home + '#help/terms">Terms of Service</a> / <a href="' + U.home + '#help/privacy">Privacy Policy</a> / <a href="' + U.home + '#help/support">Contact</a><br>&copy; 2011 ' + U.esc(name) + '.com — Best viewed in Firefox 4 at 1024&times;768.' +
      (CB.isLive ? '' : '<br><b class="y">DEMO MODE</b> — data is saved in this browser only. <a href="#" id="reset-demo">Reset demo data</a>');
    U.$('#logout').onclick = function () { CB.api('logout').catch(function () {}).then(function () { CB.token(''); location.href = 'index.html'; }); };
    U.$('#chattog').onclick = function (e) { e.preventDefault(); this.classList.toggle('on', document.body.classList.toggle('chat-open')); };
    U.$$('[data-auth]').forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    var rd = U.$('#reset-demo'); if (rd) rd.onclick = function (e) { e.preventDefault(); if (confirm('Wipe all demo data and start fresh?')) { CB.resetDemo(); location.href = 'index.html'; } };
    U.$('#bell').onclick = toggleBell;
    U.nav(active); U.paint(); chatcol(); strip();
    if (U.me) CB.api('notifications').then(function (l) { U.notes = l; var seen = Number(localStorage.getItem('cb_seen') || 0), n = l.filter(function (x) { return x.date > seen; }).length; if (n) { U.$('#bellc').textContent = n; U.$('#bellc').classList.remove('hidden'); } }).catch(function () {});
  };
  U.nav = function (active) { U.$$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === active); }); };
  U.paint = function () {
    var u = U.me;
    document.body.classList.toggle('is-user', !!u);
    document.body.classList.toggle('is-admin', !!u && u.role === 'admin');
    if (!u) return;
    U.$$('[data-u=balance]').forEach(function (el) { el.textContent = U.c(u.balance); });
    var t = U.$('#tav'); if (t) t.innerHTML = '<a href="' + U.home + '#profile" title="' + U.esc(u.username) + ' — level ' + u.level + '">' + U.av(u.username, u.level) + '</a>';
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

  // ---------- live strip ----------
  function strip() {
    var s = U.$('#strip'); if (!s) return;
    CB.api('publicStats').then(function (st) {
      U.cpd = st.coinsPerDollar; U.stats = st;
      var chips = st.feed.map(function (f) { return '<div class="chip">' + U.av(f.username) + '<span><small>' + U.esc(f.what) + '</small><b>' + U.esc(f.username) + '</b></span><em>' + U.c(f.coins) + '</em></div>'; }).join('');
      s.innerHTML = '<div>' + (chips || '<div class="chip"><span><b>Be the first to earn today!</b></span></div>') + chips + '</div>';
      if (U.onStats) U.onStats(st);
    }).catch(function (e) {
      s.innerHTML = '<p class="msg err"><b>Backend error:</b> ' + U.esc(e.message) + '</p>';
    });
  }

  // ---------- chat column ----------
  var chatIds = '', chatTab = 'chat';
  var RULES = ['Be respectful — no harassment, hate or threats.', 'No begging for coins or referrals.', 'No spam, flooding or advertising other sites.', 'No sharing personal info (yours or others\').', 'English only in main chat.', 'Staff decisions are final. Breaking rules = mute or ban.'];
  function chatcol() {
    var c = U.$('#chatcol'); if (!c || document.body.classList.contains('page-admin')) return;
    c.innerHTML = '<div class="ctabs"><button type="button" data-ct="chat" class="on">Chat</button><button type="button" data-ct="rules">Rules</button><button type="button" data-ct="support">Support</button></div><div class="cbody" id="cbody"></div>' +
      '<form class="cform" id="cform">' + (U.me ? '<input type="text" maxlength="200" placeholder="Type message here..." aria-label="Chat message"><button class="btn btn-g btn-xs" type="submit">Send</button>' : '<a class="btn btn-g btn-blk" href="#" data-auth="login">Login to chat</a>') + '</form>';
    U.$$('[data-ct]', c).forEach(function (b) { b.onclick = function () { chatTab = b.getAttribute('data-ct'); U.$$('[data-ct]', c).forEach(function (x) { x.classList.toggle('on', x === b); }); drawTab(); }; });
    var la = U.$('[data-auth]', c); if (la) la.onclick = function (e) { e.preventDefault(); U.authModal('login'); };
    U.$('#cform').onsubmit = function (e) {
      e.preventDefault(); var i = U.$('input', this); if (!i || !i.value.trim()) return;
      CB.api('chatSend', { message: i.value }).then(function (l) { i.value = ''; drawChat(l, true); }).catch(U.err);
    };
    drawTab();
    setInterval(function () { if (!document.hidden && chatTab === 'chat') loadChat(); }, 15000);
  }
  function drawTab() {
    var b = U.$('#cbody'); U.$('#cform').classList.toggle('hidden', chatTab !== 'chat');
    if (chatTab === 'chat') { chatIds = ''; b.innerHTML = '<p class="muted">Loading chat...</p>'; loadChat(true); return; }
    if (chatTab === 'rules') { b.innerHTML = '<div class="cmsg"><div class="who">Chat Rules</div><ol style="margin:0;padding-left:18px">' + RULES.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ol></div>'; return; }
    b.innerHTML = '<div class="cmsg"><div class="who">Contact Support</div><form class="f" id="sform"><input type="text" name="name" placeholder="Your name" required value="' + U.esc(U.me ? U.me.username : '') + '"><input type="email" name="email" placeholder="Email" required value="' + U.esc(U.me ? U.me.email : '') + '">' +
      '<select name="subject"><option>Missing coins</option><option>Withdrawal question</option><option>Account / login</option><option>Report a user</option><option>Other</option></select><textarea name="message" rows="5" placeholder="How can we help?" required></textarea><p class="msg hidden"></p><button class="btn btn-o" type="submit">Send</button></form></div>' +
      '<p class="muted">Missing offer coins? Contact the offerwall\'s own support from inside the wall first — they can see your completion.</p>';
    U.$('#sform').onsubmit = function (e) {
      e.preventDefault(); var f = this, bt = U.$('button', f), m = U.$('.msg', f); U.busy(bt, true);
      CB.api('contact', U.fd(f)).then(function () { U.busy(bt, false); f.message.value = ''; U.say(m, 'Sent! We usually reply within 24h by email.', 'ok'); }).catch(function (x) { U.busy(bt, false); U.say(m, x.message); });
    };
  }
  function loadChat(force) { CB.api('chatList').then(function (l) { if (chatTab === 'chat') drawChat(l, force); }).catch(function () {}); }
  function drawChat(l, force) {
    var ids = l.map(function (m) { return m.id; }).join(); if (ids === chatIds && !force) return; chatIds = ids;
    var box = U.$('#cbody'), atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    box.innerHTML = l.map(function (m) {
      return '<div class="cmsg"><div class="who">' + U.av(m.username) + (m.admin ? '' : U.lvl(m.level)) + ' ' + U.esc(m.username) + (m.admin ? ' <span class="role">Owner</span>' : '') +
        (U.me && U.me.role === 'admin' ? '<span class="x" data-del="' + U.esc(m.id) + '" title="Delete">&times;</span>' : '') + '</div>' + U.esc(m.message) + '</div>';
    }).join('') || '<p class="muted">No messages yet. Say hi!</p>';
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
