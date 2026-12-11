/* CashBlitz member site (index.html) — 2009 layout.
 * Public: #home #proof #forum #help #contests        Members: #dashboard #earn #surveys #offerwalls #quests #videos
 * #games #apps #wall/ID #checkin #promo #refer #referrals #cashout (#shop) #account
 */
(function () {
  var U = CB.ui, api = CB.api, $ = U.$, $$ = U.$$, esc = U.esc, I = U.ic;
  var view, me, timers = [];
  var SITE = (window.CB_CONFIG && CB_CONFIG.SITE_NAME) || 'CashBlitz';
  var CATS = { surveys: ['Daily Surveys', ['surveys']], offerwalls: ['Offer Walls', null], quests: ['Paid-To-Click (PTC)', ['tasks']], videos: ['Watch Videos', ['videos']], games: ['Play Games', ['games']], apps: ['Mobile App Offers', ['offers']] };

  U.boot('', 'home').then(function (m) {
    me = m; view = $('#view');
    window.addEventListener('hashchange', route);
    window.addEventListener('message', function (e) { if (e.data === 'cb-refresh') U.refreshMe(); });
    route();
  });

  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  function fail(e) { view.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; }
  function box(title, body, right) { return '<div class="box"><div class="bh"><span>' + title + '</span>' + (right || '') + '</div>' + body + '</div>'; }
  function head(title, right) { return '<div class="ph"><h2>' + esc(title) + '</h2>' + (right || '') + '</div>'; }
  /* Member pages get the sidebar; guests get a join prompt. */
  function memPage(active, html) { view.innerHTML = me ? '<div class="mem2">' + U.memSide(active) + '<div class="col">' + html + '</div></div>' : html; }
  function needLogin(title) {
    if (me) return false;
    view.innerHTML = '<div class="box" style="max-width:520px;margin:20px auto">' + '<div class="bh"><span>' + esc(title) + '</span></div><div class="bb" style="text-align:center"><p>Members only — create a free account or log in to continue.</p>' +
      '<div class="inl" style="justify-content:center"><a class="btn btn-g btn-lg" href="#" data-auth="join">Register for Free</a><a class="btn btn-k btn-lg" href="#" data-auth="login">Login</a></div></div></div>';
    $$('[data-auth]', view).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    return true;
  }
  var NAVMAP = { dashboard: '', wall: 'offerwalls', surveys: 'earn', quests: 'earn', videos: 'earn', games: 'earn', apps: 'earn', checkin: 'earn', promo: 'earn', refer: '', referrals: '', shop: 'cashout', account: '', proof: '', event: 'event' };

  function route() {
    clearTimers(); U.closeModal(); U.onStats = null;
    var parts = (location.hash || '#home').slice(1).split('/'), name = R[parts[0]] ? parts[0] : 'home';
    U.nav(NAVMAP[name] != null ? NAVMAP[name] : name);
    $$('#mnav a').forEach(function (a) { var n = a.getAttribute('data-nav'); a.classList.toggle('on', n === name || (n === 'home' && name === 'dashboard') || (n === 'earn' && /^(earn|offerwalls|surveys|quests|videos|wall|checkin|promo)$/.test(name)) || (n === 'cashout' && name === 'shop')); });
    view.innerHTML = '<p class="muted">Loading...</p>';
    R[name](parts[1], parts[2]);
    window.scrollTo(0, 0);
  }
  var R = {};

  // =============== HOME (2009 portal) ===============
  R.home = function () {
    var go = function (h) { return me ? '#' + h : '#join'; };
    function way(ic, tone, title, text, cta, href) {
      return '<a class="mcard" href="' + href + '"><span class="mic ' + tone + '"><img src="images/' + ic + '" alt=""></span><b>' + title + '</b><p>' + text + '</p><em>' + cta + ' <svg viewBox="0 0 24 24"><path d="M5 12h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></em></a>';
    }
    function pay(ic, name, sub) { return '<a class="mpay" href="' + go('cashout') + '"><img src="images/' + ic + '" alt=""><span><b>' + name + '</b><small>' + sub + '</small></span></a>'; }
    view.innerHTML = '<div class="mh"><div class="mmain">' +
      '<section class="mhero"><div class="mtx"><span class="mtag"><i class="live"></i> Paying members daily since 2010</span>' +
        '<h1>Get paid for<br><em>surveys, apps &amp; games</em></h1><p>Earn points for simple online tasks and cash out to PayPal, crypto or gift cards — from just $1.</p>' +
        '<div class="mcta">' + (me ? '<a class="btn btn-b btn-lg" href="#earn">Start earning</a><a class="btn btn-k btn-lg" href="#cashout">Cash out</a>' : '<a class="btn btn-g btn-lg" href="#" data-auth="join">Join free</a><a class="btn btn-k btn-lg" href="#" data-auth="login">Log in</a>') + '</div>' +
        '<div class="mnums"><div><b id="rs2">—</b><span>paid out</span></div><div><b id="rs3">—</b><span>members</span></div><div><b id="rs4">—</b><span>online now</span></div></div></div>' +
        '<div class="mart"><img src="images/hero-laptop.svg" alt=""><div class="mfloat" id="mfloat"></div></div></section>' +
      '<section><div class="mhead"><h2>Ways to earn</h2><a href="' + go('earn') + '">See all</a></div><div class="mways">' +
        way('ic-survey.svg', 't-blue', 'Surveys &amp; offers', 'Share your opinion and try new products.', 'Complete offers', go('offerwalls')) +
        way('ic-apps.svg', 't-green', 'Apps &amp; mobile tasks', 'Install apps and reach simple goals.', 'Download apps', go('apps')) +
        way('ic-games.svg', 't-orange', 'Games &amp; videos', 'Play games and watch short videos.', 'Play games', go('games')) + '</div></section>' +
      '<section><div class="mhead"><h2>Cash out your way</h2><a href="' + go('cashout') + '">Rewards shop</a></div><div class="mpays">' +
        pay('pay-paypal.svg', 'PayPal', 'Cash payouts') + pay('pay-btc.svg', 'Bitcoin', 'Crypto') + pay('pay-ltc.svg', 'Litecoin', 'Fast &amp; low fees') + pay('pay-sol.svg', 'Solana', 'Crypto') + pay('gift-box.svg', 'Gift cards', 'Visa, Amazon &amp; more') + '</div></section>' +
      '</div><aside class="mside"><div class="mchat"><div class="mch"><b>Community chat</b><span><i class="dot"></i><em id="rs4b">—</em> online</span></div><div id="hchat"></div>' +
        (me ? '' : '<p class="mjoin"><a href="#" data-auth="login">Log in</a> to chat with other members.</p>') + '</div></aside></div>';
    $$('[data-auth]', view).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    $$('a[href="#join"]', view).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal('join'); }; });
    U.shoutbox($('#hchat'));
    function fill(st) {
      if (!$('#rs2')) return;
      $('#rs2').textContent = U.short(st.paidUsd); $('#rs3').textContent = U.c(st.members); $('#rs4').textContent = U.c(st.online); $('#rs4b').textContent = U.c(st.online);
      $('#mfloat').innerHTML = st.withdrawals.slice(0, 2).map(function (w) { return '<div><img src="' + U.payIcon(w.rewardName) + '" alt=""><span><b>' + esc(w.username) + '</b><small>just cashed out</small></span><em>$' + Number(w.usd).toFixed(2) + '</em></div>'; }).join('');
    }
    if (U.stats) fill(U.stats); U.onStats = fill;
    if (!me && location.hash === '#login') U.authModal('login');
  };

  // =============== DASHBOARD ===============
  R.dashboard = function () {
    if (needLogin('Dashboard')) return;
    Promise.all([U.refreshMe(), api('dailyGoal'), api('offerwalls')]).then(function (res) {
      var u = me = res[0], g = res[1], walls = res[2].filter(function (w) { return !w.disabled; }), d = U.meData.dash || { pendingUsd: 0, paidUsd: 0 };
      var pct = Math.round(g.done / g.need * 100), cols = ['#3f8fd6', '#43a047', '#e0663a', '#9c5bd1', '#d4a017', '#26a69a'];
      var tiles = walls.slice(0, 8).map(function (w, i) {
        return '<a class="etile" href="#wall/' + encodeURIComponent(w.id) + '"><i style="background:' + esc(w.color || cols[i % 6]) + '">' + (w.logo ? '<img src="' + esc(w.logo) + '" alt="">' : esc(String(w.name).charAt(0))) + '</i><span><b>' + esc(w.name) + '</b><small>' + esc(w.description || w.badge || 'Earn points') + '</small></span><em>Earn</em></a>';
      }).join('');
      memPage('dashboard',
        '<div class="dtop"><div class="dbal"><span>Your balance</span><b>' + U.usd(u.balance) + '</b><small>' + U.c(u.balance) + ' points</small>' +
          '<div class="inl"><a class="btn btn-o" href="#cashout">Cash Out</a><a class="btn btn-b" href="#earn">Earn Points</a></div></div>' +
          '<div class="dmini"><div><span>Pending</span><b>$' + d.pendingUsd.toFixed(2) + '</b></div><div><span>Cashed out</span><b>$' + d.paidUsd.toFixed(2) + '</b></div>' +
          '<div class="lvl"><span>Level ' + u.level + '</span><div class="bar"><div style="width:' + u.levelPct + '%"></div></div><small>' + U.c(Math.max(0, u.nextLevelAt - u.lifetime)) + ' pts to level ' + (u.level + 1) + '</small></div></div></div>' +
        '<div class="dgoal"><div><b>Daily goal</b><span>' + g.done + ' of ' + g.need + ' tasks' + (g.coins ? ' &rarr; ' + U.usd(g.coins) + ' bonus' : '') + '</span></div><div class="bar"><div style="width:' + pct + '%"></div></div>' +
          (g.claimed ? '<span class="g">Claimed &#10003;</span>' : g.ready ? '<button class="btn btn-g btn-xs" id="gclaim" type="button">Claim</button>' : '<span class="muted">' + pct + '%</span>') + '</div><p class="msg hidden" id="gmsg"></p>' +
        '<h2 class="rsec">Start earning</h2>' + (tiles ? '<div class="egrid">' + tiles + '</div>' : '<p class="muted">No offer walls are switched on yet.</p>'));
      var gc = $('#gclaim'); if (gc) gc.onclick = function () { U.busy(gc, true); api('claimGoal').then(function (r) { U.me = me = r.user; U.paint(); R.dashboard(); }).catch(function (x) { U.busy(gc, false); U.say('#gmsg', x.message); }); };
    }).catch(fail);
  };

  // =============== EARNING ===============
  var GROUPS = [['offers', 'Offers & Apps'], ['surveys', 'Surveys'], ['games', 'Games'], ['tasks', 'Tasks & PTC'], ['videos', 'Videos']];
  var ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function wallCard(w) {
    var tag = w.disabled ? '<span class="otag off">Paused</span>' : w.badge ? '<span class="otag">' + esc(w.badge) + '</span>' : '';
    return '<a class="ocard' + (w.disabled ? ' off' : '') + '" href="#wall/' + encodeURIComponent(w.id) + '">' + tag +
      '<div class="olg">' + (w.logo ? '<img src="' + esc(w.logo) + '" alt="' + esc(w.name) + '">' : '<b style="color:' + esc(w.color || '#3f7fc5') + '">' + esc(w.name) + '</b>') + '</div>' +
      '<b class="onm">' + esc(w.name) + '</b><p>' + esc(w.disabled ? 'Temporarily unavailable' : (w.description || GROUPS.filter(function (g) { return g[0] === (w.category || 'offers'); }).map(function (g) { return g[1]; })[0] || 'Offers')) + '</p>' +
      '<span class="obtn">Start earning ' + ARROW + '</span></a>';
  }
  function notice() { return U.meData.announcement ? '<div class="anote"><svg viewBox="0 0 24 24"><path d="M3 10v4a1 1 0 0 0 1 1h2l4 4V5L6 9H4a1 1 0 0 0-1 1zm13.5 2A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg><span>' + esc(U.meData.announcement) + '</span></div>' : ''; }
  function extras() {
    var x = [['checkin', 'Daily bonus', 'Free points every hour', 't-green', U.ic.check], ['promo', 'Promo codes', 'Redeem free points', 't-orange', U.ic.tag], ['refer', 'Refer friends', (U.meData.referralPercent || 10) + '% of their earnings', 't-blue', U.ic.users], ['contests', 'Contests', 'Daily & weekly prizes', 't-purple', U.ic.trophy]];
    return '<section><div class="mhead"><h2>More ways to earn</h2></div><div class="xgrid">' + x.map(function (e) { return '<a class="xtile" href="#' + e[0] + '"><span class="xic ' + e[3] + '">' + e[4] + '</span><span><b>' + e[1] + '</b><small>' + e[2] + '</small></span>' + ARROW + '</a>'; }).join('') + '</div></section>';
  }
  function wallPage(active, title, walls, withExtras) {
    var have = GROUPS.filter(function (g) { return walls.some(function (w) { return (w.category || 'offers') === g[0]; }); });
    var chips = have.length > 1 ? '<div class="ochips"><button type="button" class="on" data-g="all">All <span>' + walls.length + '</span></button>' + have.map(function (g) { return '<button type="button" data-g="' + g[0] + '">' + g[1] + ' <span>' + walls.filter(function (w) { return (w.category || 'offers') === g[0]; }).length + '</span></button>'; }).join('') + '</div>' : '';
    memPage(active, notice() + '<section><div class="mhead"><h2>' + title + '</h2>' + (walls.length ? '<span class="muted">' + walls.length + ' available</span>' : '') + '</div>' + chips +
      (walls.length ? '<div class="ogrid" id="ogrid">' + walls.map(wallCard).join('') + '</div>' : '<div class="oempty">Nothing here yet — check back soon!' + (me.role === 'admin' ? ' (Admin → Offerwalls; set the category.)' : '') + '</div>') + '</section>' + (withExtras ? extras() : ''));
    $$('.ochips button').forEach(function (b) { b.onclick = function () {
      $$('.ochips button').forEach(function (x) { x.classList.toggle('on', x === b); }); var g = b.getAttribute('data-g');
      $$('#ogrid .ocard').forEach(function (c, i) { c.style.display = g === 'all' || (walls[i].category || 'offers') === g ? '' : 'none'; });
    }; });
  }
  function wallList(key) {
    var c = CATS[key];
    if (needLogin(c[0])) return;
    api('offerwalls').then(function (walls) {
      wallPage(key, c[0], c[1] ? walls.filter(function (w) { return c[1].indexOf(w.category || 'offers') >= 0; }) : walls, key === 'offerwalls');
    }).catch(fail);
  }
  R.surveys = function () { wallList('surveys'); }; R.offerwalls = function () { wallList('offerwalls'); }; R.quests = function () { wallList('quests'); };
  R.videos = function () { wallList('videos'); }; R.games = function () { wallList('games'); }; R.apps = function () { wallList('apps'); };
  R.earn = function () {
    if (needLogin('Earn Points')) return;
    api('offerwalls').then(function (walls) { wallPage('earn', 'Offerwalls', walls, true); }).catch(fail);
  };
  R.wall = function (id) {
    if (needLogin('Offer Wall')) return;
    api('offerwalls').then(function (walls) {
      var w = walls.filter(function (x) { return x.id === id && !x.disabled; })[0];
      if (!w) { memPage('offerwalls', '<p class="msg err">That offer wall is not available. <a href="#offerwalls">Back</a></p>'); return; }
      memPage('offerwalls', box(esc(w.name), (w.embed ? '<iframe class="wallframe" src="' + esc(w.url) + '" title="' + esc(w.name) + '"></iframe>' : '<div class="bb" style="text-align:center"><p>This offer wall opens in its own tab.</p><a class="btn btn-g btn-lg" target="_blank" rel="noopener" href="' + esc(w.url) + '">Open ' + esc(w.name) + '</a></div>'),
        '<span class="inl"><a class="btn btn-k btn-xs" href="#offerwalls">&larr; All</a><a class="btn btn-b btn-xs" target="_blank" rel="noopener" href="' + esc(w.url) + '">New tab</a></span>') +
        '<p class="muted">Points are added when the network confirms your completion — usually instantly, some offers take up to 24h.</p>');
      timers.push(setInterval(function () { if (!document.hidden) U.refreshMe(); }, 45000));
    }).catch(fail);
  };
  R.checkin = function () {
    if (needLogin('Daily Bonus & Faucet')) return;
    Promise.all([U.refreshMe(), api('poll')]).then(function (res) {
      var u = me = res[0];
      memPage('checkin', '<div class="two">' + box('Faucet', '<div class="bb faucet"><img src="images/ic-faucet.svg" alt="" width="64"><div class="big">+' + U.c(u.faucetAmount) + '</div><div class="muted">points every ' + U.meData.faucetMinutes + ' minutes · bigger at higher levels (you are level ' + u.level + ')</div>' +
        '<div class="timer" id="ft"></div><button class="btn btn-g btn-lg" id="fb" type="button">Claim Free Points</button><p class="msg hidden" id="fm" style="margin-top:8px"></p></div>') +
        box('Daily Bonus Poll', '<div class="bb" id="poll"></div>') + '</div>');
      var b = $('#fb');
      function tick() { var left = me.faucetReadyAt - Date.now(); b.disabled = left > 0; $('#ft').textContent = left > 0 ? 'Next claim in ' + U.dur(left) : 'Ready!'; }
      tick(); timers.push(setInterval(tick, 1000));
      b.onclick = function () { b.disabled = true; api('faucet').then(function (r) { U.me = me = r.user; U.paint(); U.say('#fm', '+' + U.c(r.coins) + ' points added!', 'ok'); tick(); }).catch(function (x) { U.say('#fm', x.message); tick(); }); };
      drawPoll(res[1]);
    }).catch(fail);
  };
  function drawPoll(p) {
    var el = $('#poll'); if (!el) return;
    el.innerHTML = '<p>' + esc(p.question) + '</p>' + (p.voted != null ? p.options.map(function (o, i) { return '<div style="margin:6px 0"><div class="inl" style="justify-content:space-between"><span>' + esc(o.label) + (p.voted === i ? ' <b class="g">&#10003;</b>' : '') + '</span><span class="muted">' + o.pct + '%</span></div><div class="bar"><div style="width:' + o.pct + '%"></div></div></div>'; }).join('') + '<p class="muted">Thanks for voting! New poll tomorrow.</p>'
      : '<form class="f" id="pf">' + p.options.map(function (o, i) { return '<label class="ck"><input type="radio" name="c" value="' + i + '"> ' + esc(o.label) + '</label>'; }).join('') + '<div><button class="btn btn-g" type="submit">Vote' + (p.coins ? ' (+' + p.coins + ' pts)' : '') + '</button></div><p class="msg hidden"></p></form>');
    var f = $('#pf'); if (f) f.onsubmit = function (e) { e.preventDefault(); var c = $('input:checked', f); if (!c) return U.say($('.msg', f), 'Pick an answer first.'); api('pollVote', { choice: c.value }).then(function (r) { U.me = me = r.user; U.paint(); drawPoll(r); }).catch(function (x) { U.say($('.msg', f), x.message); }); };
  }
  R.promo = function () {
    if (needLogin('Promo Codes')) return;
    memPage('promo', box('Promo Codes', '<div class="bb"><p>Codes are posted in the forum, on our socials and during giveaways. Each code works once per account.</p><form class="inl" id="pf"><input type="text" name="code" maxlength="24" placeholder="Enter promo code" style="text-transform:uppercase" required><button class="btn btn-y" type="submit">Redeem</button></form><p class="msg hidden" style="margin-top:8px"></p></div>'));
    $('#pf').onsubmit = function (e) { e.preventDefault(); var b = $('button', this), m = $('.msg', view); U.busy(b, true); api('redeemPromo', { code: this.code.value }).then(function (r) { U.busy(b, false); U.me = me = r.user; U.paint(); U.say(m, '+' + U.c(r.coins) + ' points added!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); }); };
  };

  // =============== REFERRALS ===============
  R.refer = function () {
    if (needLogin('Referrals')) return;
    api('referrals').then(function (r) {
      var link = U.siteBase() + 'index.html?ref=' + encodeURIComponent(me.refCode || me.username);
      var banner = '<a href="' + esc(link) + '"><img src="' + esc(U.siteBase()) + 'images/logo.svg" alt="' + esc(SITE) + ' - Earn Cash Online" width="300"></a>';
      memPage('refer', box('Referral Link &amp; Banners', '<div class="bb"><p>Earn <b class="y">' + r.percent + '%</b> of every offer your referrals complete — for life, at no cost to them.</p>' +
        '<label class="f"><b>Your referral link</b><div class="inl"><input type="text" readonly value="' + esc(link) + '" id="rl"><button class="btn btn-g btn-xs" type="button" data-cp="rl">Copy</button></div></label>' +
        '<div class="sh">Banner for forums &amp; websites</div><div class="panel pad" style="text-align:center;background:#171b20"><img src="images/logo.svg" alt="" style="height:60px"></div>' +
        '<div class="inl" style="margin-top:6px"><input type="text" readonly value="' + esc(banner) + '" id="rb"><button class="btn btn-g btn-xs" type="button" data-cp="rb">Copy HTML</button></div>' +
        '<div class="dstats" style="margin-top:12px"><div class="dstat"><span>Referrals</span><b>' + r.list.length + '</b></div><div class="dstat"><span>Earned</span><b>' + U.c(r.total) + ' pts</b></div><div class="dstat"><span>Value</span><b>' + U.usd(r.total) + '</b></div><div class="dstat"><span>Commission</span><b>' + r.percent + '%</b></div></div></div>'));
      $$('[data-cp]').forEach(function (b) { b.onclick = function () { $('#' + b.getAttribute('data-cp')).select(); try { document.execCommand('copy'); b.textContent = 'Copied!'; } catch (e) {} }; });
    }).catch(fail);
  };
  R.referrals = function () {
    if (needLogin('My Referrals')) return;
    api('referrals').then(function (r) {
      memPage('referrals', box('My Referrals', U.table(['Member', 'Joined', 'Level', 'You earned'], r.list.map(function (x) { return '<tr><td>' + esc(x.username) + '</td><td>' + U.date(x.joined) + '</td><td>' + U.lvl(x.level) + '</td><td>' + U.coin(x.earned) + '</td></tr>'; }), 'No referrals yet — <a href="#refer">get your link</a>.')));
    }).catch(fail);
  };

  // =============== CASHOUT ===============
  var RCAT = [['cash', 'Cash'], ['crypto', 'Crypto'], ['giftcard', 'Gift Cards']];
  R.shop = function () { location.hash = 'cashout'; };
  R.cashout = function () {
    if (needLogin('Cashout / Withdraw')) return;
    Promise.all([U.refreshMe(), api('rewards'), api('myWithdrawals')]).then(function (res) {
      var u = me = res[0], rewards = res[1], w = res[2];
      if (w.some(function (x) { return x.status === 'Processing'; })) timers.push(setInterval(function () { api('syncMyPayouts').then(function (l) { if (!l.some(function (x) { return x.status === 'Processing'; })) R.cashout(); }).catch(function () {}); }, 45000));
      var html = '<div class="box"><div class="bb"><div class="dstats"><div class="dstat big"><span>Available Balance</span><b>' + U.usd(u.balance) + '</b></div><div class="dstat"><span>Points</span><b>' + U.c(u.balance) + '</b></div>' +
        '<div class="dstat"><span>Pending</span><b>' + w.filter(function (x) { return x.status === 'Pending' || x.status === 'Processing'; }).length + '</b></div><div class="dstat"><span>Paid</span><b>' + w.filter(function (x) { return x.status === 'Paid'; }).length + '</b></div></div></div></div>';
      var cat = U.meData.giftCatalog || {};
      RCAT.forEach(function (c) {
        var l = rewards.filter(function (r) { return r.category === c[0] && !(cat.on && c[0] === 'giftcard'); });
        if (c[0] === 'giftcard' && cat.on) { html += box('Gift Cards <span class="muted" style="font-weight:normal">— Visa, Mastercard &amp; hundreds of brands from $' + cat.minUsd + '</span>', '<div class="bb" id="gcat"><p class="muted">Loading gift cards...</p></div>'); }
        if (l.length) html += box(c[1], '<div class="bb"><div class="walls">' + l.map(function (r) {
          return '<div class="wall' + (r.active ? '' : ' off') + '" data-rw="' + esc(r.id) + '"><div class="lb"><img src="' + esc(r.logo || U.payIcon(r.name)) + '" alt="" style="height:34px"></div><div class="nm">' + esc(r.name) + '</div>' +
            '<div class="ds">from ' + U.usd(r.denoms[0] || r.minCoins) + (r.feeCoins ? ' · fee ' + U.c(r.feeCoins) : ' · no fee') + (r.instant ? '<br><span class="y">&#9889; Instant · Lv ' + ((U.meData.instant || {}).level || 5) + '+</span>' : '') + '</div><a class="btn btn-o btn-xs" href="#">' + (r.active ? 'Withdraw' : 'Unavailable') + '</a></div>';
        }).join('') + '</div><div class="panel pad hidden" data-pick="' + c[0] + '" style="margin-top:10px"></div></div>');
      });
      html += box('Withdrawal History', U.table(['Date', 'Method', 'Points', 'Value', 'Status', 'Details'], w.map(function (x) { return '<tr><td>' + U.dt(x.requested) + '</td><td>' + esc(x.rewardName) + '</td><td>' + U.c(x.coins) + '</td><td>$' + x.usd.toFixed(2) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.payRef(x) + '</td></tr>'; }), 'No withdrawals yet.'));
      memPage('cashout', html);
      if (cat.on) giftCatalog(cat);
      $$('[data-rw]').forEach(function (t) { $('a', t).onclick = function (e) { e.preventDefault(); $$('.wall').forEach(function (x) { x.classList.toggle('sel', x === t); }); picker(rewards.filter(function (r) { return r.id === t.getAttribute('data-rw'); })[0]); }; });
    }).catch(fail);
  };
  function picker(r) {
    $$('[data-pick]').forEach(function (p) { p.classList.add('hidden'); p.innerHTML = ''; });
    var bx = $('[data-pick="' + r.category + '"]'); bx.classList.remove('hidden');
    var opts = r.denoms.length ? r.denoms : [1, 2, 5, 10].map(function (k) { return r.minCoins * k; }), sel = opts[0], ins = U.meData.instant || {};
    var insNote = r.instant ? (me.level >= ins.level ? '<p class="msg ok" style="margin-bottom:8px">&#9889; Instant payout — sent to your wallet in minutes; the transaction hash shows below.</p>' : '<p class="msg info" style="margin-bottom:8px">&#9889; Instant crypto unlocks at level ' + ins.level + ' (you are level ' + me.level + '). Until then it is sent manually.</p>') : '';
    bx.innerHTML = '<h3 style="margin-bottom:8px">' + esc(r.name) + '</h3>' + insNote + '<div class="denoms">' + opts.map(function (d) { return '<div class="denom" data-d="' + d + '"><b>' + U.usd(d) + '</b><span>' + U.c(d) + ' pts</span></div>'; }).join('') + '</div>' +
      (r.denoms.length ? '' : '<div class="inl" style="margin-top:8px"><span class="muted">Custom (points):</span><input type="number" id="camt" min="' + r.minCoins + '" step="1" style="width:130px"></div>') +
      '<div class="cost"><div class="sum"><div class="kv"><span>Value</span><b id="cv"></b></div><div class="kv"><span>Fee</span><b>' + U.c(r.feeCoins) + ' pts</b></div><div class="kv" style="border:0"><span>Total</span><b class="y" id="ct"></b></div></div>' +
      '<div class="f" style="flex:1;min-width:200px">' + (r.field ? '<label>' + esc(r.field) + '<input type="text" id="addr" required></label>' : '<span class="muted">Your code appears in Withdrawal History.</span>') + '<p class="msg hidden" id="pm"></p></div>' +
      '<button class="btn btn-o btn-lg" id="buy" type="button">Request Withdrawal</button></div>';
    function set(v) { sel = Number(v); $$('.denom', bx).forEach(function (d) { d.classList.toggle('sel', Number(d.getAttribute('data-d')) === sel); }); $('#cv').textContent = U.usd(sel); $('#ct').textContent = U.c(sel + r.feeCoins) + ' pts'; }
    $$('.denom', bx).forEach(function (d) { d.onclick = function () { var c = $('#camt'); if (c) c.value = ''; set(d.getAttribute('data-d')); }; });
    var ca = $('#camt'); if (ca) ca.oninput = function () { if (Number(ca.value)) set(ca.value); };
    set(sel);
    $('#buy').onclick = function () {
      var b = this, addr = $('#addr');
      if (!confirm('Withdraw ' + U.usd(sel) + ' as ' + r.name + ' for ' + U.c(sel + r.feeCoins) + ' points?')) return;
      U.busy(b, true);
      api('withdraw', { reward: r.id, coins: sel, address: addr ? addr.value : '' }).then(function (x) {
        U.me = me = x.user; U.paint();
        var w = x.withdrawal, msg = w.txHash ? 'Sent! Transaction hash: ' + w.txHash : x.processing ? 'Sending now! The transaction hash will appear in a few minutes.' : x.instant ? 'Done! Your code is in Withdrawal History.' : 'Request sent! You\'ll get a notification when it\'s paid.' + (x.instantMsg ? ' (' + x.instantMsg + ')' : '');
        R.cashout(); setTimeout(function () { alert(msg); }, 60);
      }).catch(function (x) { U.busy(b, false); U.say('#pm', x.message); });
    };
    bx.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }



  // =============== GIFT CARD CATALOG (Giftbit) ===============
  function giftCatalog(cat) {
    var el = $('#gcat'), q = '', off = 0, list = [], total = 0, seq = 0;
    function load(more) {
      var my = ++seq;
      if (!more) { off = 0; list = []; el.innerHTML = '<p class="muted">Loading gift cards...</p>'; }
      api('giftBrands', { search: q, offset: off }).then(function (r) { if (my !== seq) return; total = r.total; list = list.concat(r.brands); off = r.offset + r.brands.length; draw(); })
        .catch(function (e) { el.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; });
    }
    function draw() {
      el.innerHTML = '<div class="inl" style="margin-bottom:10px"><input type="text" id="gcq" placeholder="Search gift cards (Visa, Amazon, Starbucks...)" value="' + esc(q) + '" style="flex:1"></div>' +
        (list.length ? '<div class="walls">' + list.map(function (x, i) {
          return '<div class="wall" data-gi="' + i + '"><div class="lb" style="background:#fff">' + (x.image ? '<img src="' + esc(x.image) + '" alt="' + esc(x.name) + '" loading="lazy" style="max-height:48px;max-width:92%">' : '<b style="color:#333">' + esc(x.name) + '</b>') + '</div><div class="nm">' + esc(x.name) + '</div><a class="btn btn-o btn-xs" href="#">Withdraw</a></div>';
        }).join('') + '</div>' + (off < total ? '<div style="text-align:center;margin-top:10px"><button class="btn btn-k" type="button" id="gcm">Show more (' + (total - off) + ')</button></div>' : '') : '<p class="muted">No gift cards match.</p>') +
        '<div class="panel pad hidden" id="gcpick" style="margin-top:10px"></div>';
      var qi = $('#gcq'), t;
      qi.oninput = function () { clearTimeout(t); t = setTimeout(function () { q = qi.value.trim(); load(); }, 450); };
      var more = $('#gcm'); if (more) more.onclick = function () { U.busy(more, true); load(true); };
      $$('[data-gi]', el).forEach(function (tile) { $('a', tile).onclick = function (e) { e.preventDefault(); $$('.wall', el).forEach(function (x) { x.classList.toggle('sel', x === tile); }); pickGift(list[Number(tile.getAttribute('data-gi'))]); }; });
    }
    load();
  }
  function pickGift(brand) {
    var bx = $('#gcpick'); bx.classList.remove('hidden'); bx.innerHTML = '<p class="muted">Loading amounts...</p>'; bx.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    api('giftBrand', { code: brand.code }).then(function (b) {
      var opts = b.options.slice(), range = b.range;
      if (range) [1, 2, 5, 10, 15, 20, 25, 50, 100].forEach(function (v) { if (v >= range.min && v <= range.max && opts.indexOf(v) < 0) opts.push(v); });
      opts.sort(function (a, c) { return a - c; });
      if (!opts.length) { bx.innerHTML = '<p class="msg info">' + esc(b.name) + ' is not available in our price range right now. Pick another card.</p>'; return; }
      var sel = opts[0];
      function pts(v) { var x = v * U.cpd; return Math.round(x + x * (b.feePct || 0) / 100); }
      bx.innerHTML = '<div class="inl" style="gap:12px;margin-bottom:8px">' + (b.image ? '<div style="background:#fff;padding:4px 8px;border-radius:6px"><img src="' + esc(b.image) + '" alt="" style="height:34px"></div>' : '') + '<h3 style="margin:0">' + esc(b.name) + '</h3></div>' +
        '<div class="denoms">' + opts.map(function (v) { return '<div class="denom" data-v="' + v + '"><b>$' + v + '</b><span>' + U.c(pts(v)) + ' pts</span></div>'; }).join('') + '</div>' +
        (range ? '<div class="inl" style="margin-top:8px"><span class="muted">Other amount ($' + range.min + '–$' + range.max + '):</span><input type="number" id="gcamt" min="' + range.min + '" max="' + range.max + '" step="0.01" style="width:110px"></div>' : '') +
        '<div class="cost"><div class="sum"><div class="kv"><span>Card value</span><b id="gcv"></b></div><div class="kv" style="border:0"><span>Cost</span><b class="y" id="gct"></b></div></div>' +
        '<div class="f" style="flex:1;min-width:200px"><span class="muted">You get a link to reveal your code, by email to <b>' + esc(me.email) + '</b> and in Withdrawal History.</span>' + (b.disclaimer ? '<span class="muted" style="font-size:11px">' + esc(b.disclaimer) + '</span>' : '') + '<p class="msg hidden" id="gcm2"></p></div>' +
        '<button class="btn btn-o btn-lg" id="gcbuy" type="button">Request Gift Card</button></div>';
      function set(v) { sel = Math.round(Number(v) * 100) / 100; $$('.denom', bx).forEach(function (d) { d.classList.toggle('sel', Number(d.getAttribute('data-v')) === sel); }); $('#gcv').textContent = '$' + sel.toFixed(2); $('#gct').textContent = U.c(pts(sel)) + ' pts'; }
      $$('.denom', bx).forEach(function (d) { d.onclick = function () { var c = $('#gcamt'); if (c) c.value = ''; set(d.getAttribute('data-v')); }; });
      var ca = $('#gcamt'); if (ca) ca.oninput = function () { var v = Number(ca.value); if (v >= range.min && v <= range.max) set(v); };
      set(sel);
      $('#gcbuy').onclick = function () {
        var btn = this; if (!confirm('Request a $' + sel.toFixed(2) + ' ' + b.name + ' gift card for ' + U.c(pts(sel)) + ' points?')) return;
        U.busy(btn, true);
        api('withdraw', { reward: 'giftbit', code: b.code, usd: sel }).then(function (x) {
          U.me = me = x.user; U.paint(); R.cashout();
          setTimeout(function () { alert(x.instant ? 'Done! Open your gift card from Withdrawal History (we emailed the link too).' : 'Request sent! You\'ll get the gift card link by email once it\'s approved.'); }, 60);
        }).catch(function (x) { U.busy(btn, false); U.say('#gcm2', x.message); });
      };
    }).catch(function (e) { bx.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; });
  }

  // =============== SPIN EVENT ===============
  var EVT = [['Common', '#9fb0c4'], ['Uncommon', '#5fd068'], ['Rare', '#4aa8ff'], ['Epic', '#b57bff'], ['Legendary', '#ffc83d']];
  var COIN = '<svg class="ecoin" viewBox="0 0 48 48"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".55" stop-color="#f5b82a"/><stop offset="1" stop-color="#c98612"/></linearGradient></defs><circle cx="24" cy="26" r="19" fill="#a8690a"/><circle cx="24" cy="23" r="19" fill="url(#cg)"/><circle cx="24" cy="23" r="14.5" fill="none" stroke="#fff3c4" stroke-opacity=".7" stroke-width="1.6"/><text x="24" y="30" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="19" fill="#9a5f05">$</text></svg>';
  R.event = function () {
    api('event', {}).then(function (ev) {
      if (!ev.on) { view.innerHTML = '<div class="oempty" style="margin:30px auto;max-width:520px">There is no event running right now. Check back soon!</div>'; return; }
      var prizes = ev.prizes, sorted = prizes.slice().sort(function (a, b) { return a - b; });
      function tier(v) { var i = sorted.indexOf(v), n = sorted.length; return EVT[Math.min(4, Math.floor(i / n * 5))]; }
      function color(v) { return tier(v)[1]; }
      function tile(v) { var t = tier(v); return '<div class="evt" style="--c:' + t[1] + '">' + COIN + '<b>' + U.c(v) + '</b><small>' + t[0] + '</small></div>'; }
      var REP = 14, strip = ''; for (var r = 0; r < REP; r++) strip += prizes.map(tile).join('');
      var m = ev.me || { spinsLeft: 0, won: 0, toNext: ev.per };
      view.innerHTML = '<div class="evwrap"><h1 class="evh">' + U.ic.spark + esc(ev.name) + U.ic.spark + '</h1>' +
        '<div class="evbox"><div class="evreel" id="evreel"><div class="evstrip" id="evstrip">' + strip + '</div><span class="evwin"></span><span class="evptr t"></span><span class="evptr b"></span></div>' +
        '<div class="evctl"><button class="btn btn-b btn-lg" id="evspin" type="button"' + (me && m.spinsLeft ? '' : ' disabled') + '>' + (me ? 'Spin' : 'Log in to spin') + '</button>' +
        '<p>Spins left: <b id="evleft">' + m.spinsLeft + '</b></p><p>Won during event: <b id="evwon">' + U.c(m.won) + '</b> pts</p>' + (me ? '<p class="muted" id="evnext">' + U.c(m.toNext) + ' more offer points for your next spin</p>' : '') + (m.bonus ? '<p class="g" style="font-size:13px">Includes ' + m.bonus + ' free spin' + (m.bonus > 1 ? 's' : '') + ' from the team</p>' : '') + '<p class="msg hidden" id="evmsg"></p></div></div>' +
        '<div class="evinfo"><h3>How does it work?</h3><p>Every <b>' + U.c(ev.per) + ' points</b> you earn from offers during the event gives you 1 spin, with prizes from ' + U.c(sorted[0]) + ' to ' + U.c(sorted[sorted.length - 1]) + ' points!</p>' +
        '<h3>What prizes can be won?</h3><p>Every spin wins! Prizes: ' + sorted.map(function (v) { return U.c(v); }).join(', ') + ' points. Prizes go straight to your balance.</p></div>' +
        (ev.recent.length ? '<div class="evinfo"><h3>Latest winners</h3><div class="evwins">' + ev.recent.map(function (x) { return '<span>' + esc(x.username) + ' <b style="color:' + color(x.prize) + '">+' + U.c(x.prize) + '</b></span>'; }).join('') + '</div></div>' : '') + '</div>';
      var stripEl = $('#evstrip'), reel = $('#evreel'), tw = 0, pos = 0;
      function measure() { var t = $('.evt', stripEl); tw = t.offsetWidth + 12; }
      function center(i, animate) {
        measure(); var x = -(i * tw) + reel.clientWidth / 2 - (tw - 12) / 2;
        stripEl.style.transition = animate ? 'transform 5.2s cubic-bezier(.12,.72,.08,1)' : 'none'; stripEl.style.transform = 'translateX(' + x + 'px)'; pos = i;
      }
      center(prizes.length * 2 + Math.floor(prizes.length / 2), false);
      window.addEventListener('resize', function () { if ($('#evstrip')) center(pos, false); });
      var btn = $('#evspin');
      btn.onclick = function () {
        if (!me) { U.authModal('login'); return; }
        btn.disabled = true; $('#evmsg').classList.add('hidden');
        api('eventSpin').then(function (r) {
          center(prizes.length * 2 + (pos % prizes.length), false); void stripEl.offsetWidth;
          var target = prizes.length * (REP - 3) + r.index; center(target, true);
          setTimeout(function () {
            $$('.evt', stripEl)[target].classList.add('win'); reel.classList.add('hit'); setTimeout(function () { reel.classList.remove('hit'); }, 900);
            U.me = me = r.user; U.paint();
            $('#evleft').textContent = r.spinsLeft; $('#evwon').textContent = U.c(r.won); var nx = $('#evnext'); if (nx) nx.textContent = U.c(r.toNext) + ' more offer points for your next spin';
            U.say('#evmsg', 'You won ' + U.c(r.prize) + ' points!', 'ok'); btn.disabled = r.spinsLeft < 1;
            setTimeout(function () { center(prizes.length * 2 + r.index, false); var w = $('.evt.win', stripEl); if (w) w.classList.remove('win'); $$('.evt', stripEl)[prizes.length * 2 + r.index].classList.add('win'); }, 1200);
          }, 5400);
        }).catch(function (x) { U.say('#evmsg', x.message); btn.disabled = false; });
      };
      if (!me) btn.disabled = false;
    }).catch(fail);
  };

  // =============== PUBLIC: proofs, contests, forum ===============
  R.proof = function () {
    function draw(st) {
      var html = box('Payout Proofs', U.table(['Date', 'Member', 'Method', 'Amount'], st.withdrawals.map(function (w) { return '<tr><td>' + U.date(w.date) + '</td><td><img src="' + U.avImg(w.username) + '" alt="" style="width:20px;vertical-align:-5px;border-radius:2px"> ' + esc(w.username) + '</td><td><img src="' + U.payIcon(w.rewardName) + '" alt="" style="width:18px;vertical-align:-4px"> ' + esc(w.rewardName) + '</td><td class="pos">$' + w.usd.toFixed(2) + '</td></tr>'; }), 'No payouts yet.'), '<span class="muted">Total paid: <b class="g">$' + st.paidUsd.toFixed(2) + '</b></span>');
      memPage('', html);
    }
    if (U.stats) draw(U.stats); else api('publicStats').then(function (s) { U.stats = s; draw(s); }).catch(fail);
  };
  R.contests = function (period) {
    period = period || 'daily';
    api('leaderboard', { period: period }).then(function (lb) {
      var tabs = '<span class="tabs">' + [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['alltime', 'Hall of Fame']].map(function (p) { return '<button type="button" data-p="' + p[0] + '"' + (p[0] === period ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</span>';
      var r = lb.rows;
      function pod(x, cls) { return x ? '<div class="box pod ' + cls + '"><img src="' + U.avImg(x.username) + '" alt=""><h3>' + esc(x.username) + '</h3><div class="rk">#' + x.rank + ' · ' + U.usd(x.coins) + '</div>' + (x.prize ? '<div class="y" style="margin-top:4px">+' + U.c(x.prize) + ' pts prize</div>' : '') + '</div>' : '<div></div>'; }
      memPage('contests', box('Contests &amp; Leaderboards', '<div class="bb">' + (period === 'alltime' ? '<p class="muted">All-time top earners.</p>' : '<p class="muted">Ends in <b class="y" id="lbt"></b>' + (lb.mine ? ' · You are <b class="g">#' + lb.mine.rank + '</b>' : '') + '. Only offer wall points count.</p>') +
        (r.length ? '<div class="podium">' + pod(r[1], '') + pod(r[0], 'p1') + pod(r[2], '') + '</div>' : '') + '</div>' +
        U.table(['#', 'Member', 'Earned', 'Prize'], r.map(function (x) { return '<tr><td>' + x.rank + '</td><td>' + esc(x.username) + '</td><td>' + U.usd(x.coins) + '</td><td>' + (x.prize ? '<span class="g">+' + U.c(x.prize) + '</span>' : '—') + '</td></tr>'; }), 'Nobody yet — complete an offer to take 1st place!'), tabs));
      $$('[data-p]').forEach(function (b) { b.onclick = function () { location.hash = 'contests/' + b.getAttribute('data-p'); }; });
      if (period !== 'alltime') { var t = function () { var el = $('#lbt'); if (el) el.textContent = U.dur(lb.end - Date.now()); }; t(); timers.push(setInterval(t, 1000)); }
    }).catch(fail);
  };
  R.forum = function () {
    function draw(l) {
      var bx = $('#fbox'); if (!bx) return;
      bx.innerHTML = l.slice().reverse().map(function (m) { return '<div class="proofs"><div class="pr"><img src="' + U.avImg(m.username) + '" alt=""><div style="min-width:0"><b>' + esc(m.username) + '</b> ' + (m.admin ? '<span class="role">Admin</span>' : (m.level ? U.lvl(m.level) : '')) + ' <span class="muted">' + U.ago(m.date) + '</span><div>' + esc(m.message) + '</div></div></div></div>'; }).join('') || '<p class="muted pad">No posts yet. Start the conversation!</p>';
    }
    memPage('forum', box('Forums &amp; Chat', (me ? '<form class="inl bb" id="ff"><input type="text" maxlength="200" placeholder="Share a tip, ask a question..." style="flex:1"><button class="btn btn-g" type="submit">Post</button></form>' : '<p class="bb muted">Log in to post. Be friendly — no begging, spam or referral links.</p>') + '<div id="fbox"><p class="muted pad">Loading...</p></div>'));
    var f = $('#ff'); if (f) f.onsubmit = function (e) { e.preventDefault(); var i = $('input', f); if (!i.value.trim()) return; api('chatSend', { message: i.value }).then(function (l) { i.value = ''; draw(l); }).catch(U.err); };
    api('chatList').then(draw).catch(fail);
    timers.push(setInterval(function () { if (!document.hidden) api('chatList').then(draw).catch(function () {}); }, 30000));
  };

  // =============== ACCOUNT ===============
  R.account = function (tab) {
    if (needLogin('My Account')) return;
    tab = tab || 'withdrawals';
    Promise.all([U.refreshMe(), api('myOffers'), api('myWithdrawals')]).then(function (res) {
      var u = me = res[0], o = res[1], w = res[2];
      function row(main, sub, right, badge) { return '<div class="hrow"><div><b>' + main + '</b><small>' + sub + '</small></div><div class="hr">' + (badge || '') + '<span>' + right + '</span></div></div>'; }
      var lists = {
        withdrawals: w.map(function (x) { return '<div class="hrow"><div><b>' + esc(x.rewardName) + '</b><small>' + U.date(x.requested) + ' · ' + U.c(x.coins) + ' pts</small><div class="hdet">' + U.payRef(x) + '</div></div><div class="hr">' + U.bd(x.status) + '<span>$' + x.usd.toFixed(2) + '</span></div></div>'; }).join(''),
        completed: o.completed.map(function (x) { return row(esc(x.description), U.dt(x.date), '+' + U.c(x.amount) + ' pts', U.bd(x.status)); }).join(''),
        held: o.held.map(function (x) { return row(esc(x.description), x.releaseAt ? 'Releases ' + U.date(x.releaseAt) + ' · or sooner if you send proof to <a href="#help/support">support</a>' : U.dt(x.date), U.c(x.amount) + ' pts', U.bd('Pending', 'On hold')); }).join(''),
        chargebacks: o.chargebacks.map(function (x) { return row(esc(x.description), U.dt(x.date), U.c(x.amount) + ' pts', ''); }).join('')
      };
      var empty = { withdrawals: 'No withdrawals yet.', completed: 'No completed offers yet.', held: 'No offers on hold.', chargebacks: 'No chargebacks. Nice!' };
      if (o.held.length && tab === 'held') empty.held = '';
      var tabs = [['withdrawals', 'Withdrawals'], ['completed', 'Offers'], ['held', 'On hold'], ['chargebacks', 'Chargebacks']];
      memPage('account',
        '<div class="aprof"><img src="' + U.avImg(u.username) + '" alt=""><div class="ai"><h2>' + esc(u.username) + '</h2><small>Member since ' + U.date(u.joined) + ' · ID <span class="mono" style="user-select:all">' + esc(u.id) + '</span></small>' +
          '<div class="alvl"><b>Level ' + u.level + '</b><div class="bar"><div style="width:' + u.levelPct + '%"></div></div><span>' + U.c(Math.max(0, u.nextLevelAt - u.lifetime)) + ' pts to level ' + (u.level + 1) + '</span></div></div>' +
          '<div class="anums"><div><span>Balance</span><b>' + U.usd(u.balance) + '</b></div><div><span>Total earned</span><b>' + U.c(u.lifetime) + '</b></div><div><span>Referrals</span><b>' + o.referred + '</b></div></div></div>' +
        '<div class="acols"><div class="box"><div class="bh"><span>Settings</span></div><div class="bb">' +
          '<form class="f" id="acc"><label>Email<input type="email" name="email" value="' + esc(u.email) + '"></label><label>New password <em class="hint">(leave empty to keep)</em><input type="password" name="newPassword" autocomplete="new-password"></label>' +
          '<label>Current password <em class="hint">(needed to save)</em><input type="password" name="currentPassword" required autocomplete="current-password"></label><div class="inl"><button class="btn btn-b" type="submit">Save</button><p class="msg hidden"></p></div></form>' +
          '<form class="f" id="pf" style="margin-top:14px;padding-top:14px;border-top:1px solid #2a5480"><label>Referral code<div class="inl"><input type="text" name="refCode" value="' + esc(u.refCode) + '" maxlength="20" style="flex:1"><button class="btn btn-k btn-xs" type="submit">Change</button></div></label>' +
          '<label class="switch"><input type="checkbox" id="hl"' + (u.hideLevel ? ' checked' : '') + '> Hide my level in chat</label><p class="msg hidden"></p></form></div></div>' +
        '<div class="box"><div class="bh"><span>History</span></div><div class="atabs">' + tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
          '<div class="hlist">' + (lists[tab] || '<p class="muted pad" style="margin:0">' + empty[tab] + '</p>') + '</div></div></div>');
      $$('[data-t]').forEach(function (b) { b.onclick = function () { location.hash = 'account/' + b.getAttribute('data-t'); }; });
      $('#pf').onsubmit = function (e) { e.preventDefault(); var m = $('.msg', this); api('updateProfile', { refCode: this.refCode.value }).then(function (r) { U.me = me = r.user; U.say(m, 'Referral code changed.', 'ok'); }).catch(function (x) { U.say(m, x.message); }); };
      $('#hl').onchange = function () { var m = $('#pf .msg'); api('updateProfile', { hideLevel: this.checked }).then(function (r) { U.me = me = r.user; U.say(m, r.user.hideLevel ? 'Level hidden in chat.' : 'Level shown in chat.', 'ok'); }).catch(function (x) { U.say(m, x.message); }); };
      $('#acc').onsubmit = function (e) { e.preventDefault(); var f = this, b = $('button', f), m = $('.msg', f); U.busy(b, true); api('updateAccount', U.fd(f)).then(function (r) { U.busy(b, false); U.me = me = r.user; f.currentPassword.value = f.newPassword.value = ''; U.say(m, 'Saved!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); }); };
    }).catch(fail);
  };

  // =============== SUPPORT / HELP ===============
  var HELP = {
    earning: ['Earning Points', [
      ['How do I earn?', 'Pick an offer wall (Surveys, Paid-To-Click, Videos, Games or Offers) and complete offers — each shows how many points it pays. You can also claim the hourly faucet, vote in the daily poll, finish the Daily Goal, redeem promo codes, win contests and refer friends.'],
      ['Why are my points on hold?', 'Any single offer worth more than 4,000 points is held for up to 30 days to protect against fraud, then added to your balance automatically. Want it sooner? Open a support ticket with proof of completion (a screenshot of the offer or the confirmation email) and we can release it right away. You can see held offers in My Account → On hold.'],
      ['Why didn\'t my offer credit?', 'Most offers credit within minutes, some take up to 24 hours. Follow every step, use a new account for app offers, and turn off ad-blockers and VPNs. Still missing? See Contacting Offer Walls.'],
      ['Why don\'t I get surveys?', 'Surveys depend on your country, age and profile answers. Answer profile questions honestly — screening out is normal, so try several survey walls.']]],
    withdrawing: ['Cashing Out', [
      ['How do I cash out?', 'Go to Cashout / Withdraw, pick a method, choose an amount and press Request Withdrawal. The points (plus any fee) leave your balance straight away.'],
      ['How long does it take?', 'Gift cards in stock are delivered instantly. PayPal and crypto are usually sent within 24 hours.'],
      ['Why was my withdrawal denied?', 'Usually because of multiple accounts, VPN/proxy use or reversed offers. Denied points go back to your balance unless fraud was found.']]],
    offerwalls: ['Contacting Offer Walls', [['How do I contact an offer wall?', 'Open the offer wall and use its Support / Missing Reward button. Send your User ID (shown in My Account) and proof such as a screenshot. Only the offer wall can see your completion.']]],
    support: ['Contact Support', []],
    terms: ['Terms of Service', [['Terms', 'TEMPLATE — replace [BRACKETED] text before launch. You must be 16+. One account per person, household and device. VPNs, proxies, bots and fake information lead to a ban and loss of points. Points have no cash value until redeemed; we may change rates, rewards and minimums. Reversed offers (chargebacks) are removed from your balance. We may review, hold or deny withdrawals if we suspect fraud. Contact: [YOUR EMAIL] · [YOUR COMPANY].']]],
    privacy: ['Privacy Policy', [['Privacy', 'We store your username, email, a salted hash of your password, your earnings and payout details to run your account and pay you. Offer walls receive your user ID, never your email. We never sell your data. Email [YOUR EMAIL] to export or delete it.']]]
  };
  R.help = function (topic, qi) {
    if (topic === 'faq') topic = 'earning';
    topic = HELP[topic] ? topic : 'earning'; qi = Number(qi) || 0;
    var t = HELP[topic], q = t[1][qi] || t[1][0];
    var body = topic === 'support' ? '<p class="muted">Missing offer points? Contact the offer wall first. For anything else, write to us:</p><form class="f" id="sform"><div class="g2"><input type="text" name="name" placeholder="Your name" required value="' + esc(me ? me.username : '') + '"><input type="email" name="email" placeholder="Email" required value="' + esc(me ? me.email : '') + '"></div>' +
        '<select name="subject"><option>Missing points</option><option>Withdrawal question</option><option>Account / login</option><option>Report a user</option><option>Other</option></select><textarea name="message" rows="5" placeholder="How can we help?" required></textarea><div><button class="btn btn-g" type="submit">Send Message</button></div><p class="msg hidden"></p></form>'
      : (t[1].length > 1 ? '<div class="qbtns">' + t[1].map(function (x, i) { return '<button type="button" data-q="' + i + '"' + (i === qi ? ' class="on"' : '') + '>' + esc(x[0]) + '</button>'; }).join('') + '</div>' : '') + '<p style="line-height:1.7">' + esc(q[1]) + '</p>';
    var html = '<div class="help"><div class="box menu">' + Object.keys(HELP).map(function (k) { return '<button type="button" data-h="' + k + '"' + (k === topic ? ' class="on"' : '') + '>' + HELP[k][0] + '</button>'; }).join('') + '</div>' + box(esc(t[0]), '<div class="bb">' + body + '</div>') + '</div>';
    memPage('', html);
    $$('[data-h]').forEach(function (b) { b.onclick = function () { location.hash = 'help/' + b.getAttribute('data-h'); }; });
    $$('[data-q]').forEach(function (b) { b.onclick = function () { location.hash = 'help/' + topic + '/' + b.getAttribute('data-q'); }; });
    var f = $('#sform'); if (f) f.onsubmit = function (e) { e.preventDefault(); var b = $('button', f), m = $('.msg', f); U.busy(b, true); api('contact', U.fd(f)).then(function () { U.busy(b, false); f.message.value = ''; U.say(m, 'Sent! We usually reply within 24 hours by email.', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); }); };
  };
})();
