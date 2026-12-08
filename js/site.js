/* CashBlitz member site — one page (index.html): #home #earn #offerwalls #surveys #wall/ID #shop #leaders #profile #help */
(function () {
  var U = CB.ui, api = CB.api, $ = U.$, $$ = U.$$, esc = U.esc;
  var view, me, timers = [];
  var WCAT = [['offers', 'Offers', 'moneybag'], ['tasks', 'Tasks', 'step-2'], ['surveys', 'Surveys', 'step-1'], ['games', 'Games', 'trophy'], ['videos', 'Videos', 'step-3']];
  var RCAT = [['crypto', 'Crypto'], ['cash', 'Cash'], ['giftcard', 'Gift cards']];

  U.boot('', 'home').then(function (m) {
    me = m; view = $('#view');
    window.addEventListener('hashchange', route);
    window.addEventListener('message', function (e) { if (e.data === 'cb-refresh') U.refreshMe(); });
    route();
  });

  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  function head(icon, title, right) { return '<div class="ph"><h2>' + (icon ? '<img src="images/' + icon + '.svg" alt="">' : '') + esc(title) + '</h2>' + (right || '') + '</div>'; }
  function fail(e) { view.innerHTML = '<p class="msg err" style="margin-top:16px">' + esc(e.message) + '</p>'; }
  function needLogin() { if (me) return false; U.authModal('join'); return true; }
  function tile(o) {
    return '<div class="owc' + (o.off ? ' off' : '') + '">' + (o.badge ? '<span class="rib">' + esc(o.badge) + '</span>' : '') +
      '<a class="lb"' + (o.attrs || '') + '>' + (o.logo ? '<img src="' + esc(o.logo) + '" alt="' + esc(o.name) + '">' : '<b style="color:' + esc(o.color || '#1667b8') + '">' + esc(o.name) + '</b>') + '</a>' +
      '<div class="nm">' + esc(o.title || o.name) + '</div><div class="ft"><a class="btn btn-g btn-xs"' + (o.attrs || '') + '>' + (o.off ? 'Disabled' : esc(o.btn || 'Earn Points')) + '</a><em>' + (o.sub || '') + '</em></div></div>';
  }
  function sect(icon, label, body, link) { return '<div class="sh"><span>' + esc(label) + '</span>' + (link || '') + '</div>' + body; }

  function route() {
    clearTimers(); U.closeModal();
    var parts = (location.hash || '#home').slice(1).split('/'), name = R[parts[0]] ? parts[0] : 'home';
    if (name === 'profile' && needLogin()) { location.hash = 'home'; return; }
    U.nav(name === 'wall' ? 'offerwalls' : name);
    view.innerHTML = '<p class="muted" style="margin-top:20px">Loading...</p>';
    R[name](parts[1]);
    window.scrollTo(0, 0);
  }
  var R = {};

  // ---------------- HOME ----------------
  R.home = function () {
    view.innerHTML = '<div class="hero2"><h1>Complete offers &amp;<br><span>cash out instantly!</span></h1>' +
      (me ? '<a class="btn btn-g" href="#earn">Start Earning Now<small>(NO FEES)</small></a>' : '<a class="btn btn-g" href="#" id="hjoin">Start Earning Now<small>(NO FEES)</small></a>') + '</div>' +
      sect('', 'Offerwalls', '<div class="cards" id="hwalls"><p class="muted">Loading...</p></div>', '<a href="#offerwalls">view all &raquo;</a>') +
      '<div class="stats4"><div class="panel"><h3>Completed <span>Offers</span></h3><b id="h1">—</b></div><div class="panel"><h3>Total <span>Earned</span></h3><b id="h2">—</b></div>' +
      '<div class="panel"><h3>Registered <span>Users</span></h3><b id="h3">—</b></div><div class="panel"><h3>Online <span>Users</span></h3><b id="h4">—</b></div></div>';
    var j = $('#hjoin'); if (j) j.onclick = function (e) { e.preventDefault(); U.authModal('join'); };
    function fill(s) { if (!$('#h1')) return; $('#h1').textContent = U.c(s.completedOffers); $('#h2').textContent = '$' + U.c(s.earnedUsd); $('#h3').textContent = U.c(s.members); $('#h4').textContent = U.c(s.online); }
    if (U.stats) fill(U.stats); U.onStats = fill;
    var wl = me ? api('offerwalls') : Promise.resolve(null);
    Promise.all([wl, api('poll')]).then(function (res) {
      var walls = res[0], cards = '';
      if (walls) cards = walls.slice(0, 5).map(wallCard).join('');
      else cards = ['Surveys', 'Games', 'Apps', 'Videos', 'Tasks'].map(function (n, i) { return tile({ name: n, color: ['#1667b8', '#c0261b', '#2e9a12', '#7b3fb8', '#e0700b'][i], title: n + ' Offerwalls', sub: 'Sign up', attrs: ' href="#" data-join="1"' }); }).join('');
      $('#hwalls').innerHTML = cards + pollCard(res[1]);
      $$('[data-join]').forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal('join'); }; });
      bindPoll();
    }).catch(fail);
    if (!me && location.hash === '#login') U.authModal('login');
  };
  function wallCard(w) { return tile({ name: w.name, color: w.color, logo: w.logo, badge: w.badge, off: w.disabled, sub: w.description ? '' : '', attrs: w.disabled ? '' : ' href="#wall/' + encodeURIComponent(w.id) + '"' }); }
  function pollCard(p) {
    var body;
    if (p.voted != null || !me) body = p.options.map(function (o, i) { return '<div class="res">' + esc(o.label) + (p.voted === i ? ' <b class="g">&#10004;</b>' : '') + ' <span class="muted">' + o.pct + '%</span><div class="bar"><div style="width:' + o.pct + '%"></div></div></div>'; }).join('') +
      '<div class="muted">' + (me ? 'Thanks for voting! New poll tomorrow.' : '<a href="#" data-join="1">Sign up</a> to vote' + (p.coins ? ' &amp; get ' + p.coins + ' pts' : '') + '.') + '</div>';
    else body = '<form id="pollf">' + p.options.map(function (o, i) { return '<label class="opt"><input type="radio" name="c" value="' + i + '"> ' + esc(o.label) + '</label>'; }).join('') +
      '<button class="btn btn-g btn-xs" type="submit" style="margin-top:4px">Vote' + (p.coins ? ' (+' + p.coins + ' pts)' : '') + '</button> <span class="msg hidden"></span></form>';
    return '<div class="owc poll" id="pollc"><div class="nm" style="color:#ffcb2e">Daily Bonus Poll</div><div style="font-size:11px;margin-bottom:3px">' + esc(p.question) + '</div>' + body + '</div>';
  }
  function bindPoll() {
    var f = $('#pollf'); if (!f) return;
    f.onsubmit = function (e) {
      e.preventDefault(); var c = $('input:checked', f); if (!c) return U.say($('.msg', f), 'Pick an answer.');
      api('pollVote', { choice: c.value }).then(function (r) { U.me = me = r.user; U.paint(); $('#pollc').outerHTML = pollCard(r); }).catch(function (x) { U.say($('.msg', f), x.message); });
    };
  }

  // ---------------- EARN ----------------
  function earnPage(title, filter, withExtras) {
    var excl = sect('', ((window.CB_CONFIG && CB_CONFIG.SITE_NAME) || 'CashBlitz') + ' Exclusive', '<div class="cards">' +
      tile({ name: 'Faucet', color: '#2e9a12', title: 'Daily Faucet', sub: me ? '+' + U.c(me.faucetAmount) + ' Pts' : '', btn: 'Claim', attrs: ' href="#" data-x="faucet"' }) +
      tile({ name: 'Promo Code', color: '#e0700b', title: 'Promo Codes', sub: 'Free pts', btn: 'Redeem', attrs: ' href="#" data-x="promo"' }) +
      tile({ name: 'Refer & Earn', color: '#1667b8', title: 'Refer Friends', sub: (U.meData.referralPercent || 10) + '% for life', btn: 'Invite', attrs: ' href="#" data-x="refer"' }) + '</div>');
    var ann = U.meData.announcement ? '<div class="banner">' + esc(U.meData.announcement) + '</div>' : '';
    if (!me) { view.innerHTML = head('', title) + '<div class="banner">Sign up FREE to unlock all offerwalls, the daily faucet and promo codes.</div>' + (withExtras ? excl : ''); bindX(); return; }
    api('offerwalls').then(function (walls) {
      walls = walls.filter(filter);
      var html = head('', title) + ann;
      WCAT.forEach(function (c) {
        var list = walls.filter(function (w) { return (w.category || 'offers') === c[0]; });
        if (list.length) html += sect('', c[1], '<div class="cards">' + list.map(wallCard).join('') + '</div>');
      });
      var other = walls.filter(function (w) { return !WCAT.some(function (c) { return c[0] === (w.category || 'offers'); }); });
      if (other.length) html += sect('', 'More', '<div class="cards">' + other.map(wallCard).join('') + '</div>');
      if (!walls.length) html += '<p class="msg info">Nothing here yet — check back soon!' + (me.role === 'admin' ? ' (Admin → Offerwalls)' : '') + '</p>';
      view.innerHTML = html + (withExtras ? excl : ''); bindX();
    }).catch(fail);
  }
  R.earn = function (sub) { earnPage('Earn Cash', function () { return true; }, true); if (sub === 'faucet' && me) setTimeout(faucet, 50); };
  R.offerwalls = function () { earnPage('Offerwalls', function (w) { return w.category !== 'surveys'; }, false); };
  R.surveys = function () { earnPage('Daily Surveys', function (w) { return w.category === 'surveys'; }, false); };
  function bindX() {
    $$('[data-x]').forEach(function (t) { t.onclick = function (e) { e.preventDefault(); if (needLogin()) return; ({ faucet: faucet, promo: promo, refer: function () { location.hash = 'profile'; } })[t.getAttribute('data-x')](); }; });
  }
  R.wall = function (id) {
    if (needLogin()) return;
    api('offerwalls').then(function (walls) {
      var w = walls.filter(function (x) { return x.id === id && !x.disabled; })[0];
      if (!w) { view.innerHTML = '<p class="msg err" style="margin-top:16px">That offerwall is not available. <a href="#earn">Back to Earn</a></p>'; return; }
      view.innerHTML = head('', w.name, '<span><a class="btn btn-k btn-xs" href="#offerwalls">&laquo; All offerwalls</a> <a class="btn btn-b btn-xs" target="_blank" rel="noopener" href="' + esc(w.url) + '">Open in new tab</a></span>') +
        (w.embed ? '<iframe class="wall" src="' + esc(w.url) + '" title="' + esc(w.name) + '"></iframe>' : '<div class="panel" style="text-align:center;padding:30px"><p>This offerwall opens in its own tab.</p><a class="btn btn-g btn-lg" target="_blank" rel="noopener" href="' + esc(w.url) + '">Open ' + esc(w.name) + ' &raquo;</a></div>') +
        '<p class="muted" style="margin-top:6px">Coins are added when the network confirms your completion — usually instantly, some offers take up to 24h.</p>';
      timers.push(setInterval(U.refreshMe, 20000));
    }).catch(fail);
  };
  function faucet() {
    U.refreshMe().then(function (u) {
      me = u;
      var m = U.modal('<div class="faucet"><h2>Coin Faucet</h2><div class="big">+' + U.c(u.faucetAmount) + '</div><div class="muted">coins every ' + U.meData.faucetMinutes + ' minutes · bigger at higher levels (you are level ' + u.level + ')</div>' +
        '<div class="timer" id="ft"></div><button class="btn btn-g btn-lg" id="fb" type="button">Claim Coins!</button><p class="msg hidden" id="fm" style="margin-top:10px"></p></div>');
      var b = $('#fb', m), iv;
      function tick() { var left = me.faucetReadyAt - Date.now(); b.disabled = left > 0; $('#ft', m).textContent = left > 0 ? 'Refills in ' + U.dur(left) : 'READY!'; }
      tick(); iv = setInterval(tick, 1000); m.onclose = function () { clearInterval(iv); };
      b.onclick = function () {
        b.disabled = true;
        api('faucet').then(function (r) { U.me = me = r.user; U.paint(); U.say($('#fm', m), '+' + U.c(r.coins) + ' coins added!', 'ok'); tick(); }).catch(function (x) { U.say($('#fm', m), x.message); tick(); });
      };
    }).catch(U.err);
  }
  function promo() {
    var m = U.modal('<h2 style="margin-bottom:8px">Promo Code</h2><p class="muted">Codes are posted in chat, on our socials and in giveaways.</p><form class="inl" id="pf"><input type="text" name="code" maxlength="24" placeholder="Enter code" style="text-transform:uppercase" required><button class="btn btn-y" type="submit">Redeem</button></form><p class="msg hidden" style="margin-top:8px"></p>');
    $('#pf', m).onsubmit = function (e) {
      e.preventDefault(); var b = $('button', this), msg = $('.msg', m); U.busy(b, true);
      api('redeemPromo', { code: this.code.value }).then(function (r) { U.busy(b, false); U.me = me = r.user; U.paint(); U.say(msg, '+' + U.c(r.coins) + ' coins added to your balance!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(msg, x.message); });
    };
  }

  // ---------------- SHOP ----------------
  R.shop = function () {
    var load = me ? Promise.all([api('rewards'), api('myWithdrawals')]) : Promise.resolve([(U.stats || { rewards: [] }).rewards.map(function (r, i) { return { id: 'g' + i, name: r.name, category: r.category, color: r.color, logo: r.logo, minCoins: r.min, feeCoins: 0, denoms: [], active: true }; }), []]);
    load.then(function (res) {
      var rewards = res[0], mine = res[1];
      var html = head('', 'Cash Out', me ? '<span>Balance: <span class="coins"><img src="images/logo-coin.svg" alt="">' + U.c(me.balance) + '</span> <span class="muted">≈ ' + U.usd(me.balance) + '</span></span>' : '');
      RCAT.forEach(function (c) {
        var list = rewards.filter(function (r) { return r.category === c[0]; });
        if (list.length) html += sect('', c[1], '<div class="cards">' + list.map(function (r) {
          var short = r.name.replace(/ Gift Card| Cash| \(.*\)/g, '');
          return tile({ name: short, color: r.color, logo: r.logo, off: !r.active, title: r.name, btn: 'Cash Out', sub: 'from ' + U.usd(r.denoms[0] || r.minCoins), attrs: r.active ? ' href="#" data-rw="' + esc(r.id) + '"' : '' });
        }).join('') + '</div>') + '<div class="panel pick hidden" data-pick="' + c[0] + '" style="margin:-4px 0 14px"></div>';
      });
      if (me) html += sect('', 'My Withdrawals', '<div class="panel" style="padding:0">' + U.table(['Date', 'Reward', 'Coins', 'Value', 'Status', 'Details'], mine.map(function (w) {
        return '<tr><td>' + U.dt(w.requested) + '</td><td>' + esc(w.rewardName) + '</td><td>' + U.c(w.coins) + '</td><td>$' + w.usd.toFixed(2) + '</td><td>' + U.bd(w.status) + '</td><td>' + (w.note ? '<span class="mono">' + esc(w.note) + '</span>' : '<span class="muted">' + esc(w.address) + '</span>') + '</td></tr>';
      }), 'No withdrawals yet.') + '</div>');
      view.innerHTML = html;
      $$('[data-rw]').forEach(function (t) {
        t.onclick = function (e) {
          e.preventDefault(); if (needLogin()) return;
          $$('.owc').forEach(function (x) { x.classList.toggle('sel', x.contains(t)); });
          picker(rewards.filter(function (r) { return r.id === t.getAttribute('data-rw'); })[0]);
        };
      });
    }).catch(fail);
  };
  function picker(r) {
    $$('[data-pick]').forEach(function (p) { p.classList.add('hidden'); p.innerHTML = ''; });
    var box = $('[data-pick="' + r.category + '"]'); box.classList.remove('hidden'); box.classList.remove('pick');
    var opts = r.denoms.length ? r.denoms : [1, 2, 5, 10].map(function (k) { return r.minCoins * k; });
    var sel = opts[0];
    box.innerHTML = '<div class="denoms">' + opts.map(function (d) { return '<div class="denom" data-d="' + d + '"><em>' + U.usd(d) + '</em><b>' + esc(r.name.replace(/ \(.*\)/, '')) + '</b></div>'; }).join('') + '</div>' +
      (r.denoms.length ? '' : '<div class="inl" style="margin-top:8px"><span class="muted">Or custom amount (coins):</span><input type="number" id="camt" min="' + r.minCoins + '" step="1" style="width:130px"></div>') +
      '<div class="cost"><div class="box2"><div class="kv"><span>Value</span><b id="cv"></b></div><div class="kv"><span>Fee</span><b>' + U.c(r.feeCoins) + ' coins</b></div><div class="kv"><span>Total cost</span><b class="y" id="ct"></b></div></div>' +
      '<div class="f" style="flex:1;min-width:220px">' + (r.field ? '<label>' + esc(r.field) + '<input type="text" id="addr" required></label>' : '<span class="muted">Your code will appear in My Withdrawals (and in your notifications).</span>') +
      '<p class="msg hidden" id="pm"></p></div><button class="btn btn-o btn-lg" id="buy" type="button">Purchase</button></div>';
    function set(v) { sel = Number(v); $$('.denom', box).forEach(function (d) { d.classList.toggle('sel', Number(d.getAttribute('data-d')) === sel); }); $('#cv').textContent = U.c(sel) + ' coins (' + U.usd(sel) + ')'; $('#ct').textContent = U.c(sel + r.feeCoins) + ' coins'; }
    $$('.denom', box).forEach(function (d) { d.onclick = function () { var c = $('#camt'); if (c) c.value = ''; set(d.getAttribute('data-d')); }; });
    var ca = $('#camt'); if (ca) ca.oninput = function () { if (Number(ca.value)) set(ca.value); };
    set(sel);
    $('#buy').onclick = function () {
      var b = this, addr = $('#addr');
      if (!confirm('Withdraw ' + U.usd(sel) + ' as ' + r.name + ' for ' + U.c(sel + r.feeCoins) + ' coins?')) return;
      U.busy(b, true);
      api('withdraw', { reward: r.id, coins: sel, address: addr ? addr.value : '' }).then(function (x) {
        U.me = me = x.user; U.paint(); R.shop();
        setTimeout(function () { alert(x.instant ? 'Done! Your code is in My Withdrawals.' : 'Request sent! You\'ll get a notification when it\'s processed.'); }, 50);
      }).catch(function (x) { U.busy(b, false); U.say('#pm', x.message); });
    };
    box.scrollIntoView({ block: 'nearest' });
  }

  // ---------------- LEADERS ----------------
  R.leaders = function (period) {
    period = period || 'daily';
    api('leaderboard', { period: period }).then(function (lb) {
      var tabs = '<div class="tabs">' + [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['alltime', 'All Time']].map(function (p) { return '<button type="button" data-p="' + p[0] + '"' + (p[0] === period ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>';
      var rows = lb.rows, top = [rows[1], rows[0], rows[2]];
      function pod(r, cls) {
        if (!r) return '<div class="pod"></div>';
        return '<div class="pod ' + cls + '"><span class="rw">' + (r.prize ? 'Reward ' + U.c(r.prize) + ' coins' : 'No reward') + '</span>' + U.av(r.username) +
          '<div class="panel"><span class="rk">' + ['1st', '2nd', '3rd'][r.rank - 1] + '</span><h3>' + esc(r.username) + '</h3><span class="muted">Earned <b class="y">' + U.c(r.coins) + '</b> coins</span></div></div>';
      }
      view.innerHTML = head('', 'Contests & Leaderboards', tabs) +
        (period === 'alltime' ? '<p class="muted">All-time offerwall earnings.</p>' : '<p>Time left on this leaderboard: <b class="y" id="lbt"></b>' + (lb.mine ? ' · You are <b class="g">#' + lb.mine.rank + '</b> with ' + U.c(lb.mine.coins) + ' coins' : '') + '</p>') +
        (rows.length ? '<div class="podium">' + pod(top[0], 'p2') + pod(top[1], 'p1') + pod(top[2], 'p3') + '</div>' +
          '<div class="lrows">' + rows.slice(3).map(function (r) {
            return '<div class="panel lrow"><span class="rk" style="position:static">' + r.rank + 'th</span>' + U.av(r.username) + '<div><b>' + esc(r.username) + '</b><span class="muted">Earned ' + U.c(r.coins) + '</span></div>' + (r.prize ? '<span class="rw2">Reward ' + U.c(r.prize) + '</span>' : '') + '</div>';
          }).join('') + '</div>' : '<div class="panel" style="text-align:center;padding:30px">Nobody on the board yet — complete an offer to take 1st place!</div>') +
        (lb.previous.length ? '<div class="sh" style="margin-top:14px">Previous winners</div><div class="panel" style="padding:0">' + U.table(['#', 'Member', 'Earned', 'Reward'], lb.previous.map(function (r) { return '<tr><td>' + r.rank + '</td><td>' + esc(r.username) + '</td><td>' + U.c(r.coins) + '</td><td>' + (r.prize ? U.c(r.prize) : '—') + '</td></tr>'; })) + '</div>' : '') +
        (lb.prizes.length ? '<p class="muted" style="margin-top:8px">Only offerwall earnings count. Rewards are paid in coins when the period ends.</p>' : '');
      $$('[data-p]').forEach(function (b) { b.onclick = function () { location.hash = 'leaders/' + b.getAttribute('data-p'); }; });
      if (period !== 'alltime') { var t = function () { var el = $('#lbt'); if (el) el.textContent = U.dur(lb.end - Date.now()); }; t(); timers.push(setInterval(t, 1000)); }
    }).catch(fail);
  };

  // ---------------- PROFILE ----------------
  R.profile = function (tab) {
    tab = tab || 'withdrawals';
    Promise.all([U.refreshMe(), api('myOffers'), api('myWithdrawals')]).then(function (res) {
      var u = res[0], o = res[1], w = res[2]; me = u;
      var link = U.siteBase() + 'index.html?ref=' + encodeURIComponent(u.username);
      var tabs = [['withdrawals', 'Withdrawals'], ['completed', 'Completed Offers'], ['held', 'Held Offers'], ['chargebacks', 'Chargebacks']];
      var tables = {
        withdrawals: U.table(['ID', 'Type', 'Coins', 'Status', 'Date', 'Payment Reference'], w.map(function (x) { return '<tr><td class="mono">' + esc(x.id.slice(-8)) + '</td><td>' + esc(x.rewardName) + '</td><td>' + U.c(x.coins) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.date(x.requested) + '</td><td>' + (x.note ? '<span class="mono">' + esc(x.note) + '</span>' : '—') + '</td></tr>'; }), 'No withdrawals yet.'),
        completed: U.table(['Offer', 'Coins', 'Status', 'Date'], o.completed.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.coin(x.amount) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No completed offers yet.'),
        held: U.table(['Offer', 'Coins', 'Status', 'Date'], o.held.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.c(x.amount) + '</td><td>' + U.bd('Pending', 'On hold') + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No offers on hold.'),
        chargebacks: U.table(['Offer', 'Coins', 'Date'], o.chargebacks.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.coin(x.amount) + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No chargebacks. Nice!')
      };
      view.innerHTML = head('', 'My Account') +
        '<div class="row"><div class="panel" style="display:flex;gap:12px;align-items:center"><div class="bigav">' + U.av(u.username) + '</div>' +
          '<div style="flex:1;min-width:0">' + [['Username', esc(u.username)], ['Balance', U.c(u.balance) + ' coins'], ['Total Earned', U.c(u.lifetime) + ' coins'], ['User ID', '<span class="mono">' + esc(u.id) + '</span>'], ['Email', esc(u.email)], ['Member since', U.date(u.joined)]]
            .map(function (k) { return '<div class="kv"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('') + '</div></div>' +
        '<div class="panel"><h3 style="text-align:center;color:#ffcb2e;margin-bottom:6px">Referral Program</h3>' + [['Referred By', esc(u.referrer || 'No one')], ['Referral Earnings', U.c(o.referralEarned) + ' coins'], ['Users Referred', o.referred], ['Your Referral Code', esc(u.username)], ['Referral Percentage', U.meData.referralPercent + '%']]
            .map(function (k) { return '<div class="kv"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('') +
          '<div class="inl" style="margin-top:6px"><input type="text" readonly value="' + esc(link) + '" id="rl"><button class="btn btn-g btn-xs" type="button" id="cp">Copy</button></div></div></div>' +
        '<div class="panel" style="margin-top:12px"><div class="lvbar"><span>Level ' + u.level + '</span><small>Coins required for next level: <b class="y">' + U.c(Math.max(0, u.nextLevelAt - u.lifetime)) + '</b></small><span>Level ' + (u.level + 1) + '</span></div><div class="bar"><div style="width:' + u.levelPct + '%"></div></div></div>' +
        '<div class="panel" style="margin-top:12px"><form class="f" id="acc"><div class="g3"><label>Email<input type="email" name="email" value="' + esc(u.email) + '"></label><label>New password (optional)<input type="password" name="newPassword" autocomplete="new-password"></label>' +
          '<label>Current password<input type="password" name="currentPassword" required autocomplete="current-password"></label></div><div class="inl"><button class="btn btn-b" type="submit">Save Account</button><p class="msg hidden"></p></div></form></div>' +
        '<div class="tabs wide" style="margin:14px 0 8px">' + tabs.map(function (t) { return '<button type="button" data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="panel" style="padding:0">' + tables[tab] + '</div>';
      $$('[data-tab]').forEach(function (b) { b.onclick = function () { location.hash = 'profile/' + b.getAttribute('data-tab'); }; });
      $('#cp').onclick = function () { $('#rl').select(); try { document.execCommand('copy'); this.textContent = 'Copied!'; } catch (e) {} };
      $('#acc').onsubmit = function (e) {
        e.preventDefault(); var f = this, b = $('button', f), m = $('.msg', f); U.busy(b, true);
        api('updateAccount', U.fd(f)).then(function (r) { U.busy(b, false); U.me = me = r.user; f.currentPassword.value = f.newPassword.value = ''; U.say(m, 'Saved!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
      };
    }).catch(fail);
  };

  // ---------------- HELP ----------------
  var HELP = {
    earning: ['Earning Coins', [
      ['How do I earn coins?', 'Open the Earn page and pick an offerwall. Complete surveys, install and play apps or games, or do small tasks. Each offer shows how many coins it pays. You can also claim the hourly Faucet, redeem promo codes, win leaderboard prizes and refer friends.'],
      ['Why are my coins on hold?', 'Some networks hold big offers for a few days to check for fraud. Held offers show in Profile → Held Offers and are credited automatically once approved.'],
      ['Why didn\'t my coins credit?', 'Most offers credit within minutes, some take up to 24 hours. Make sure you followed every step, used a new account for app offers, and had no ad-blocker or VPN on. Still missing? Contact the offerwall\'s support (see Contacting Offerwalls).'],
      ['Why don\'t I get any surveys?', 'Surveys depend on your country, age and profile answers. Fill out the profile questions inside each survey wall honestly — screening out is normal; try several walls.']]],
    withdrawing: ['Withdrawing Coins', [
      ['How do I withdraw?', 'Go to Shop, pick a reward, choose an amount and press Purchase. The coins (plus any fee) leave your balance immediately.'],
      ['How long does it take?', 'Gift cards in stock are delivered instantly. Crypto and PayPal are usually sent within a few hours (max 48h). You\'ll get a notification when it\'s done.'],
      ['Why was my withdrawal denied?', 'Usually because of multiple accounts, VPN/proxy use or reversed offers. Denied coins go back to your balance unless fraud was found. Contact Support if you think it\'s a mistake.']]],
    website: ['Website Issues', [
      ['The page isn\'t loading', 'Refresh with Ctrl+F5, turn off ad-blockers for this site and try another browser.'],
      ['I forgot my password', 'Send a message from the Support tab (right side) with your username and email — we\'ll reset it.']]],
    offerwalls: ['Contacting Offerwalls', [
      ['How do I contact an offerwall?', 'Open the offerwall from the Earn page and look for its Support / Help / Missing Reward button. Send your user ID (Profile page) and proof such as a screenshot of the completed step. Only the offerwall can see your completion.']]],
    support: ['Contacting Support', [
      ['How do I contact you?', 'Use the form below. We reply by email, usually within 24 hours. For missing offer points, contact the offerwall first (see Contacting Offerwalls).']]],
    terms: ['Terms of Service', [
      ['Terms', 'TEMPLATE — replace [BRACKETED] text before launch. You must be 16+. One account per person, household and device. VPNs, proxies, bots and fake info lead to a ban and loss of coins. Coins have no cash value until redeemed; we may change rates, rewards and minimums. Reversed offers (chargebacks) are removed from your balance. We may review, hold or deny withdrawals if we suspect fraud. Offers come from third-party networks. Contact: [YOUR EMAIL] · [YOUR COMPANY].']]],
    privacy: ['Privacy Policy', [
      ['Privacy', 'We store your username, email, a salted hash of your password, your earnings and payout details to run your account and pay you. Offerwalls receive your user ID, never your email. We never sell your data. Email [YOUR EMAIL] to export or delete it.']]]
  };
  function contactForm() {
    return '<form class="f" id="sform" style="margin-top:8px"><div class="g2"><input type="text" name="name" placeholder="Your name" required value="' + esc(me ? me.username : '') + '"><input type="email" name="email" placeholder="Email" required value="' + esc(me ? me.email : '') + '"></div>' +
      '<select name="subject"><option>Missing points</option><option>Withdrawal question</option><option>Account / login</option><option>Report a user</option><option>Advertising</option><option>Other</option></select>' +
      '<textarea name="message" rows="5" placeholder="How can we help?" required></textarea><p class="msg hidden"></p><div><button class="btn btn-o" type="submit">Send Message</button></div></form>';
  }
  function bindContact() {
    var f = $('#sform'); if (!f) return;
    f.onsubmit = function (e) {
      e.preventDefault(); var b = $('button', f), m = $('.msg', f); U.busy(b, true);
      api('contact', U.fd(f)).then(function () { U.busy(b, false); f.message.value = ''; U.say(m, 'Sent! We usually reply within 24 hours by email.', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
  }
  R.help = function (topic, qi) {
    topic = HELP[topic] ? topic : 'earning'; qi = Number(qi) || 0;
    var t = HELP[topic], q = t[1][qi] || t[1][0];
    view.innerHTML = head('', 'Help & FAQ') + '<div class="help"><div class="menu">' + Object.keys(HELP).map(function (k) { return '<button type="button" data-h="' + k + '"' + (k === topic ? ' class="on"' : '') + '>' + HELP[k][0] + '</button>'; }).join('') + '</div>' +
      '<div class="body panel">' + (t[1].length > 1 ? '<div class="qs">' + t[1].map(function (x, i) { return '<button type="button" data-q="' + i + '"' + (i === qi ? ' class="on"' : '') + '>' + esc(x[0]) + '</button>'; }).join('') + '</div>' : '<h3 style="margin-bottom:8px">' + esc(q[0]) + '</h3>') +
      '<p style="font-size:12.5px;line-height:1.7">' + esc(q[1]) + '</p>' + (topic === 'support' ? contactForm() : '') + '</div></div>';
    bindContact();
    $$('[data-h]').forEach(function (b) { b.onclick = function () { location.hash = 'help/' + b.getAttribute('data-h'); }; });
    $$('[data-q]').forEach(function (b) { b.onclick = function () { location.hash = 'help/' + topic + '/' + b.getAttribute('data-q'); }; });
  };
})();
