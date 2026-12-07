/* CashBlitz member pages: index.html (landing), app.html (member area), help.html */
(function () {
  var U = CB.ui, api = CB.api, $ = U.$, $$ = U.$$, esc = U.esc;
  var page = document.body.getAttribute('data-page');
  var CAT = { tasks: 'Tasks & Micro Jobs', offers: 'Offerwalls', surveys: 'Surveys', games: 'Games', videos: 'Videos' };
  var RCAT = { crypto: 'Crypto', cash: 'Cash', giftcard: 'Gift Cards' };

  try { var rf = U.qs('ref'); if (rf) localStorage.setItem('cb_ref', rf); } catch (e) {}
  function ref() { try { return localStorage.getItem('cb_ref') || ''; } catch (e) { return ''; } }

  function authForms(root) {
    $$('[data-tab]', root).forEach(function (b) { b.onclick = function () { show(b.getAttribute('data-tab')); }; });
    function show(t) { $$('[data-tab]', root).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === t); }); $$('form', root).forEach(function (f) { f.classList.toggle('hidden', f.id !== 'f-' + t); }); }
    show(location.hash === '#login' ? 'login' : 'join');
    window.addEventListener('hashchange', function () { if (location.hash === '#login' || location.hash === '#join') show(location.hash.slice(1)); });
    function done(r) { CB.token(r.token); location.href = 'app.html'; }
    $('#f-join', root).onsubmit = function (e) {
      e.preventDefault(); var d = U.fd(this), b = $('button', this), m = $('.msg', this);
      if (d.password !== d.password2) return U.say(m, 'Passwords don\'t match.');
      if (!d.agree) return U.say(m, 'Please accept the Terms of Service.');
      U.busy(b, true); api('register', { username: d.username, email: d.email, password: d.password, ref: ref() }).then(done).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
    $('#f-login', root).onsubmit = function (e) {
      e.preventDefault(); var d = U.fd(this), b = $('button', this), m = $('.msg', this);
      U.busy(b, true); api('login', d).then(done).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
    if (ref()) $('#ref-note', root).innerHTML = 'Referred by <b>' + esc(ref()) + '</b>';
  }

  // ================= LANDING =================
  if (page === 'home') U.boot('', 'home').then(function (me) {
    if (me) { location.href = 'app.html'; return; }
    authForms($('#joinbox'));
    if (!CB.isLive) $('#demo-hint').classList.remove('hidden');
    api('publicStats').then(function (s) {
      $('#s-members').textContent = U.c(s.members); $('#s-paid').textContent = '$' + s.paidUsd.toFixed(2); $('#s-bonus').textContent = U.c(s.signupBonus);
      $('#s-rate').textContent = U.c(s.coinsPerDollar) + ' coins = $1.00';
      $('#rw-list').innerHTML = s.rewards.map(function (r) { return '<span class="rw"><i style="background:' + esc(r.color) + '"></i>' + esc(r.name) + ' <span class="muted">from ' + U.usd(r.min) + '</span></span>'; }).join('');
      $('#feed').innerHTML = U.table(['Member', 'Earned on', 'Coins', 'When'], s.feed.slice(0, 8).map(function (f) { return '<tr><td>' + esc(f.username) + '</td><td>' + esc(f.what) + '</td><td>' + U.coin(f.coins) + '</td><td class="muted">' + U.ago(f.date) + '</td></tr>'; }), 'No earnings yet today.');
      $('#paid').innerHTML = U.table(['Member', 'Reward', 'Amount', 'Date'], s.withdrawals.map(function (w) { return '<tr><td>' + esc(w.username) + '</td><td>' + esc(w.rewardName) + '</td><td class="pos">$' + w.usd.toFixed(2) + '</td><td>' + U.date(w.date) + '</td></tr>'; }), 'No payouts yet.');
    });
  });

  // ================= HELP =================
  if (page === 'help') U.boot('', 'help & faq').then(function (me) {
    var f = $('#f-contact');
    if (me) { f.name.value = me.username; f.email.value = me.email; }
    f.onsubmit = function (e) {
      e.preventDefault(); var b = $('button', f), m = $('.msg', f); U.busy(b, true);
      api('contact', U.fd(f)).then(function () { U.busy(b, false); f.reset(); U.say(m, 'Thanks! We usually reply within 24 hours.', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
    $$('.site-name').forEach(function (s) { s.textContent = (window.CB_CONFIG && CB_CONFIG.SITE_NAME) || 'CashBlitz'; });
  });

  // ================= MEMBER AREA =================
  if (page !== 'app') return;
  var view, me, timers = [];
  function clearTimers() { timers.forEach(clearInterval); timers = []; }

  U.boot(CB.token() || location.hash.indexOf('#leaderboard') !== 0 ? 'user' : '', 'earn').then(function (m) {
    me = m; view = $('#view');
    side();
    window.addEventListener('hashchange', route);
    window.addEventListener('message', function (e) { if (e.data === 'cb-refresh') U.refreshMe().then(sideCard); });
    route();
  }).catch(function () {});

  function route() {
    clearTimers();
    var h = (location.hash || '#earn').slice(1), parts = h.split('/');
    var name = R[parts[0]] ? parts[0] : 'earn';
    if (!me && name !== 'leaderboard') { location.href = 'index.html#login'; return; }
    $$('.nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === name || (name === 'wall' && a.getAttribute('data-nav') === 'earn')); });
    view.innerHTML = '<p class="muted">Loading...</p>';
    R[name](parts[1]);
    window.scrollTo(0, 0);
  }
  function fail(e) { view.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; }

  var R = {};
  R.earn = function () {
    Promise.all([api('offerwalls'), api('publicStats')]).then(function (res) {
      var walls = res[0], s = res[1], cats = {};
      walls.forEach(function (w) { (cats[w.category] = cats[w.category] || []).push(w); });
      var html = (U.meData.announcement ? '<p class="msg info">&#128226; ' + esc(U.meData.announcement) + '</p>' : '') +
        U.box('<span><img src="images/moneybag.svg" alt="">Earn Coins — pick an offerwall</span><span class="muted" style="color:#ccc">' + U.c(U.cpd) + ' coins = $1.00</span>',
          '<div class="bb">' + (walls.length ? Object.keys(cats).map(function (c) {
            return '<div class="cat">' + esc(CAT[c] || c) + '</div><div class="tiles">' + cats[c].map(function (w) {
              return '<a class="tile" style="background-color:' + esc(w.color) + '" href="#wall/' + encodeURIComponent(w.id) + '">' + (w.badge ? '<span class="rib">' + esc(w.badge) + '</span>' : '') + '<b>' + esc(w.name) + '</b><small>' + esc(w.description) + '</small><small><u>Open wall &raquo;</u></small></a>';
            }).join('') + '</div>';
          }).join('') : '<p class="muted">No offerwalls are switched on yet. Admins: Admin Panel → Offerwalls.</p>') + '</div>', 'g') +
        '<div class="row">' + U.box('<span>&#9889; Live Earnings</span>', U.table(['Member', 'Offer', 'Coins'], s.feed.slice(0, 8).map(function (f) { return '<tr><td>' + esc(f.username) + '</td><td>' + esc(f.what) + '</td><td>' + U.coin(f.coins) + '</td></tr>'; }))) +
        U.box('<span>Quick Tips</span>', '<div class="bb"><p>&#10004; Finish offers exactly as described — coins arrive automatically.</p><p>&#10004; Claim the <a href="#faucet">Faucet</a> every ' + U.meData.faucetMinutes + ' minutes.</p><p>&#10004; Top earners win <a href="#leaderboard">leaderboard prizes</a>.</p><p>&#10004; Missing coins? Contact the offerwall\'s support from inside the wall.</p></div>') + '</div>';
      view.innerHTML = html;
    }).catch(fail);
  };
  R.wall = function (id) {
    api('offerwalls').then(function (walls) {
      var w = walls.filter(function (x) { return x.id === id; })[0];
      if (!w) { view.innerHTML = '<p class="msg err">That offerwall is not available. <a href="#earn">Back</a></p>'; return; }
      view.innerHTML = U.box('<span>' + esc(w.name) + '</span><span><a href="' + esc(w.url) + '" target="_blank" rel="noopener">Open in new window</a> · <a href="#earn">&laquo; All walls</a></span>',
        w.embed ? '<iframe class="wall" src="' + esc(w.url) + '" title="' + esc(w.name) + '"></iframe>' : '<div class="bb"><p>This offerwall opens in its own window.</p><a class="btn btn-g btn-lg" target="_blank" rel="noopener" href="' + esc(w.url) + '">Open ' + esc(w.name) + ' &raquo;</a></div>', 'g') +
        '<p class="muted">Coins are credited when the network confirms your completion (usually instant, some offers take up to 24h).</p>';
      timers.push(setInterval(function () { U.refreshMe().then(sideCard); }, 20000));
    }).catch(fail);
  };
  R.faucet = function () {
    U.refreshMe().then(function (u) {
      view.innerHTML = U.box('<span><img src="images/gift-box.svg" alt="">Coin Faucet</span>', '<div class="faucet"><div class="muted">You get</div><div class="big">+' + U.c(u.faucetAmount) + '</div><div class="muted">coins every ' + U.meData.faucetMinutes + ' minutes</div>' +
        '<div class="timer" id="ftime"></div><button class="btn btn-g btn-lg" id="fbtn" type="button">Claim Coins!</button><p class="msg hidden" id="fmsg" style="margin-top:8px"></p>' +
        '<p class="muted" style="margin-top:10px">Higher level = bigger faucet. You are <b>Level ' + u.level + '</b>.</p></div>', 'o');
      var b = $('#fbtn');
      function tick() {
        var left = me.faucetReadyAt - Date.now();
        if (left > 0) { b.disabled = true; $('#ftime').textContent = 'Refills in ' + U.dur(left); } else { b.disabled = false; $('#ftime').textContent = 'READY!'; }
      }
      tick(); timers.push(setInterval(tick, 1000));
      b.onclick = function () {
        b.disabled = true;
        api('faucet').then(function (r) { U.me = me = r.user; U.paint(); sideCard(); U.say('#fmsg', '+' + U.c(r.coins) + ' coins added to your balance!', 'ok'); tick(); })
          .catch(function (x) { U.say('#fmsg', x.message); tick(); });
      };
    }).catch(fail);
  };
  R.rewards = function () {
    Promise.all([api('rewards'), api('myWithdrawals'), U.refreshMe()]).then(function (res) {
      var rewards = res[0], mine = res[1], cats = {};
      rewards.forEach(function (r) { (cats[r.category] = cats[r.category] || []).push(r); });
      view.innerHTML = U.box('<span><img src="images/moneybag.svg" alt="">Withdraw Coins</span><span>Balance: <b>' + U.c(me.balance) + '</b> coins (' + U.usd(me.balance) + ')</span>',
        '<div class="bb">' + Object.keys(RCAT).filter(function (c) { return cats[c]; }).map(function (c) {
          return '<div class="cat">' + RCAT[c] + '</div><div class="tiles">' + cats[c].map(function (r) {
            var min = r.denoms[0] || r.minCoins;
            return '<a class="tile" style="background-color:' + esc(r.color) + ';min-height:70px" data-rw="' + esc(r.id) + '"><b>' + esc(r.name) + '</b><small>from ' + U.c(min) + ' coins (' + U.usd(min) + ')</small></a>';
          }).join('') + '</div>';
        }).join('') + '<div id="wform"></div></div>', 'o') +
        U.box('<span>My Withdrawals</span>', U.table(['Date', 'Reward', 'Coins', 'Value', 'Status', 'Details'], mine.map(function (w) {
          return '<tr><td>' + U.dt(w.requested) + '</td><td>' + esc(w.rewardName) + '</td><td>' + U.c(w.coins) + '</td><td>$' + w.usd.toFixed(2) + '</td><td>' + U.bd(w.status) + '</td><td>' + (w.note ? '<span class="mono">' + esc(w.note) + '</span>' : '<span class="muted">' + esc(w.address) + '</span>') + '</td></tr>';
        }), 'No withdrawals yet.'));
      $$('[data-rw]').forEach(function (t) { t.onclick = function () { $$('[data-rw]').forEach(function (x) { x.classList.remove('sel'); }); t.classList.add('sel'); form(rewards.filter(function (r) { return r.id === t.getAttribute('data-rw'); })[0]); }; });
      function form(r) {
        var amt = r.denoms.length ? '<select name="coins">' + r.denoms.map(function (d) { return '<option value="' + d + '">' + U.c(d) + ' coins — ' + U.usd(d - r.feeCoins) + ' card</option>'; }).join('') + '</select>'
          : '<input type="number" name="coins" min="' + r.minCoins + '" step="1" value="' + Math.max(r.minCoins, Math.floor(me.balance)) + '">';
        $('#wform').innerHTML = '<form class="f" style="margin-top:10px;padding:9px;background:#fffbe0;border:1px solid #d9c56a;border-radius:4px"><b style="font-size:13px">' + esc(r.name) + '</b>' +
          '<div class="g2"><label>Amount (coins)' + amt + '</label>' + (r.field ? '<label>' + esc(r.field) + '<input type="text" name="address" required></label>' : '<div class="muted" style="align-self:end">Your code appears in My Withdrawals.</div>') + '</div>' +
          '<div id="wsum" class="muted"></div><p class="msg hidden"></p><div><button class="btn btn-o" type="submit">Withdraw Now &raquo;</button></div></form>';
        var f = $('#wform form');
        function sum() { var c = Number(f.coins.value) || 0; $('#wsum').innerHTML = 'You receive <b>' + U.usd(Math.max(0, c - r.feeCoins)) + '</b>' + (r.feeCoins ? ' (fee ' + U.c(r.feeCoins) + ' coins)' : ' — no fee') + ' · Minimum ' + U.c(r.minCoins) + ' coins'; }
        f.coins.oninput = f.coins.onchange = sum; sum();
        f.onsubmit = function (e) {
          e.preventDefault(); var d = U.fd(f), b = $('button', f);
          if (!confirm('Withdraw ' + U.c(d.coins) + ' coins as ' + r.name + '?')) return;
          U.busy(b, true);
          api('withdraw', { reward: r.id, coins: d.coins, address: d.address || '' }).then(function (x) {
            U.me = me = x.user; U.paint(); sideCard(); R.rewards();
            setTimeout(function () { alert(x.instant ? 'Done! Your code is in My Withdrawals.' : 'Request sent! We\'ll process it soon.'); }, 50);
          }).catch(function (x) { U.busy(b, false); U.say($('.msg', f), x.message); });
        };
      }
    }).catch(fail);
  };
  R.leaderboard = function (period) {
    period = period || 'daily';
    api('leaderboard', { period: period }).then(function (lb) {
      var tabs = '<div class="tabs">' + ['daily', 'weekly', 'monthly'].map(function (p) { return '<button type="button" data-p="' + p + '"' + (p === period ? ' class="on"' : '') + '>' + p.toUpperCase() + '</button>'; }).join('') + '</div>';
      function rank(r) { return '<span class="medal' + (r.rank <= 3 ? ' m' + r.rank : '') + '">' + r.rank + '</span>'; }
      view.innerHTML = U.box('<span><img src="images/trophy.svg" alt="">Leaderboard</span><span>Resets in <b id="lbt"></b></span>',
        '<div class="bb">' + tabs + (lb.prizes.length ? '<p class="msg info">Prize pool: ' + lb.prizes.map(function (p, i) { return '#' + (i + 1) + ' <b>' + U.c(p) + '</b>'; }).join(' · ') + ' coins. Counts offerwall earnings only.</p>' : '<p class="muted">No prizes for this period — just bragging rights!</p>') +
        (lb.mine ? '<p>Your rank: <b>#' + lb.mine.rank + '</b> with <b>' + U.c(lb.mine.coins) + '</b> coins</p>' : (me ? '<p class="muted">Complete an offer to get on the board!</p>' : '')) + '</div>' +
        U.table(['#', 'Member', 'Earned', 'Prize'], lb.rows.map(function (r) { return '<tr><td>' + rank(r) + '</td><td><b>' + esc(r.username) + '</b></td><td>' + U.c(r.coins) + '</td><td>' + (r.prize ? '<span class="pos">' + U.c(r.prize) + '</span>' : '—') + '</td></tr>'; }), 'Nobody yet — be the first!'), 'o') +
        U.box('<span>Last ' + period.replace('ly', '').replace('dai', 'day') + '\'s winners</span>', U.table(['#', 'Member', 'Earned', 'Prize'], lb.previous.map(function (r) { return '<tr><td>' + rank(r) + '</td><td>' + esc(r.username) + '</td><td>' + U.c(r.coins) + '</td><td>' + (r.prize ? U.c(r.prize) : '—') + '</td></tr>'; }), 'No winners.'));
      $$('[data-p]').forEach(function (b) { b.onclick = function () { location.hash = 'leaderboard/' + b.getAttribute('data-p'); }; });
      function tick() { $('#lbt').textContent = U.dur(lb.end - Date.now()); } tick(); timers.push(setInterval(tick, 1000));
    }).catch(fail);
  };
  R.referrals = function () {
    api('referrals').then(function (r) {
      var link = U.siteBase() + 'index.html?ref=' + encodeURIComponent(me.username);
      view.innerHTML = U.box('<span><img src="images/step-2.svg" alt="">Refer Friends — earn ' + r.percent + '% forever</span>',
        '<div class="bb"><p>Share your link. You earn <b>' + r.percent + '%</b> of every offer your referrals complete, for life — at no cost to them.</p>' +
        '<div class="inl"><input type="text" readonly value="' + esc(link) + '" onclick="this.select()"><button class="btn btn-g" type="button" id="cp">Copy</button></div>' +
        '<div class="stat" style="margin-top:8px"><div><b>' + r.list.length + '</b><span>Referrals</span></div><div><b>' + U.c(r.total) + '</b><span>Coins earned</span></div><div><b>' + U.usd(r.total) + '</b><span>Value</span></div></div></div>', 'g') +
        U.box('<span>My Referrals</span>', U.table(['Member', 'Joined', 'Level', 'You earned'], r.list.map(function (x) { return '<tr><td>' + esc(x.username) + '</td><td>' + U.date(x.joined) + '</td><td>' + U.lvl(x.level) + '</td><td>' + U.coin(x.earned) + '</td></tr>'; }), 'No referrals yet. Share your link!'));
      $('#cp').onclick = function () { var i = $('input', view); i.select(); try { document.execCommand('copy'); this.textContent = 'Copied!'; } catch (e) {} };
    }).catch(fail);
  };
  R.history = function (type) {
    api('transactions').then(function (tx) {
      var types = ['all', 'offer', 'faucet', 'promo', 'referral', 'withdraw'];
      type = type || 'all';
      var list = tx.filter(function (t) { return type === 'all' || t.type === type; });
      view.innerHTML = U.box('<span>Earnings History</span>', '<div class="bb"><div class="tabs">' + types.map(function (t) { return '<button type="button" data-t="' + t + '"' + (t === type ? ' class="on"' : '') + '>' + t.toUpperCase() + '</button>'; }).join('') + '</div></div>' +
        U.table(['Date', 'Type', 'Description', 'Coins', 'Status'], list.map(function (t) { return '<tr><td>' + U.dt(t.date) + '</td><td>' + esc(t.type) + '</td><td>' + esc(t.description) + '</td><td>' + U.coin(t.amount) + '</td><td>' + U.bd(t.status) + '</td></tr>'; }), 'No transactions.'));
      $$('[data-t]').forEach(function (b) { b.onclick = function () { location.hash = 'history/' + b.getAttribute('data-t'); }; });
    }).catch(fail);
  };
  R.account = function () {
    view.innerHTML = '<div class="row">' + U.box('<span><img src="images/avatar.svg" alt="">My Profile</span>', '<div class="bb">' +
      [['Username', esc(me.username)], ['Email', esc(me.email)], ['Level', U.lvl(me.level) + ' ' + me.levelPct + '%'], ['Balance', U.c(me.balance) + ' coins'], ['Lifetime earned', U.c(me.lifetime) + ' coins'], ['Member since', U.date(me.joined)], ['Referred by', esc(me.referrer || '—')], ['User ID', '<span class="mono">' + esc(me.id) + '</span>']]
        .map(function (k) { return '<div class="kv"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('') + '</div>') +
      U.box('<span>Change Email / Password</span>', '<form class="f bb" id="acc"><label>Email<input type="email" name="email" value="' + esc(me.email) + '"></label><label>New password <span class="muted">(blank = keep)</span><input type="password" name="newPassword" autocomplete="new-password"></label>' +
        '<label>Current password<input type="password" name="currentPassword" required autocomplete="current-password"></label><p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Save Changes</button></div></form>') + '</div>';
    $('#acc').onsubmit = function (e) {
      e.preventDefault(); var f = this, b = $('button', f), m = $('.msg', f); U.busy(b, true);
      api('updateAccount', U.fd(f)).then(function (r) { U.busy(b, false); U.me = me = r.user; f.currentPassword.value = f.newPassword.value = ''; U.say(m, 'Saved!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
  };

  // ----- sidebar: profile, promo, chat -----
  function side() {
    var s = $('#side');
    s.innerHTML = (me ? '<div class="box"><div class="bh"><span><img src="images/avatar.svg" alt="">My Account</span></div><div class="bb" id="card"></div></div>' +
      U.box('<span>&#127873; Promo Code</span>', '<form class="bb inl" id="promo"><input type="text" name="code" placeholder="Enter code" maxlength="24" style="text-transform:uppercase"><button class="btn btn-y" type="submit">Redeem</button><p class="msg hidden" style="width:100%"></p></form>', 'o')
      : '<div class="box"><div class="bb" style="text-align:center"><b>Join free and start earning!</b><br><a class="btn btn-g btn-lg" style="margin-top:6px" href="index.html#join">Sign Up</a></div></div>') +
      '<div class="box"><div class="bh g"><span>&#128172; Live Chat</span><span class="muted" style="color:#eaffd8" id="chatn"></span></div><div class="chat" id="chat"></div>' +
      (me ? '<form class="chatf" id="chatf"><input type="text" maxlength="200" placeholder="Say something..." aria-label="Chat message"><button class="btn btn-k btn-xs" type="submit">Send</button></form>' : '') + '</div>';
    sideCard();
    if (me) $('#promo').onsubmit = function (e) {
      e.preventDefault(); var f = this, m = $('.msg', f), b = $('button', f);
      U.busy(b, true);
      api('redeemPromo', { code: f.code.value }).then(function (r) { U.busy(b, false); U.me = me = r.user; U.paint(); sideCard(); f.code.value = ''; U.say(m, '+' + U.c(r.coins) + ' coins!', 'ok'); })
        .catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
    var cf = $('#chatf');
    if (cf) cf.onsubmit = function (e) {
      e.preventDefault(); var i = $('input', cf); if (!i.value.trim()) return;
      api('chatSend', { message: i.value }).then(function (l) { i.value = ''; drawChat(l, true); }).catch(U.err);
    };
    loadChat(true); setInterval(function () { if (!document.hidden) loadChat(); }, 8000);
  }
  function sideCard() {
    var c = $('#card'); if (!c || !U.me) return; me = U.me;
    c.innerHTML = '<div style="display:flex;gap:8px;align-items:center"><img src="images/avatar.svg" alt="" width="40" height="40"><div><b style="font-size:13px">' + esc(me.username) + '</b> ' + U.lvl(me.level) + '<br><span class="muted">Member since ' + U.date(me.joined) + '</span></div></div>' +
      '<div style="margin:6px 0 2px" class="muted">Level ' + me.level + ' → ' + (me.level + 1) + ' (' + U.c(me.lifetime) + ' / ' + U.c(me.nextLevelAt) + ')</div><div class="bar"><div style="width:' + me.levelPct + '%"></div></div>' +
      '<div class="kv" style="margin-top:6px"><span>Balance</span><b>' + U.c(me.balance) + ' <span class="muted">(' + U.usd(me.balance) + ')</span></b></div><div class="kv"><span>Lifetime</span><b>' + U.c(me.lifetime) + '</b></div>' +
      '<div class="kv"><span>Faucet</span><b>' + (me.faucetReadyAt > Date.now() ? '<span class="muted">' + U.dur(me.faucetReadyAt - Date.now()) + ' left</span>' : '<a href="#faucet">READY!</a>') + '</b></div>';
  }
  var chatIds = '';
  function loadChat(force) { api('chatList').then(function (l) { drawChat(l, force); }).catch(function () {}); }
  function drawChat(l, force) {
    var ids = l.map(function (m) { return m.id; }).join();
    if (ids === chatIds && !force) return; chatIds = ids;
    var box = $('#chat'), atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    box.innerHTML = l.map(function (m) {
      return '<div class="m">' + U.lvl(m.level, m.admin) + '<b class="' + (m.admin ? 'adm' : '') + '">' + esc(m.username) + ':</b> ' + esc(m.message) + ' <span class="muted">' + U.ago(m.date) + '</span>' +
        (me && me.role === 'admin' ? '<span class="x" data-del="' + esc(m.id) + '" title="Delete">&times;</span>' : '') + '</div>';
    }).join('') || '<p class="muted">No messages yet.</p>';
    $('#chatn').textContent = l.length + ' msgs';
    $$('[data-del]', box).forEach(function (x) { x.onclick = function () { api('adminDeleteChat', { id: x.getAttribute('data-del') }).then(function (l2) { drawChat(l2, true); }).catch(U.err); }; });
    if (atBottom || force) box.scrollTop = box.scrollHeight;
  }
})();
