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
  function memPage(active, html) { view.innerHTML = me ? '<div class="mem">' + U.memSide(active) + '<div class="col">' + html + '</div></div>' : html; }
  function needLogin(title) {
    if (me) return false;
    view.innerHTML = '<div class="box" style="max-width:520px;margin:20px auto">' + '<div class="bh"><span>' + esc(title) + '</span></div><div class="bb" style="text-align:center"><p>Members only — create a free account or log in to continue.</p>' +
      '<div class="inl" style="justify-content:center"><a class="btn btn-g btn-lg" href="#" data-auth="join">Register for Free</a><a class="btn btn-k btn-lg" href="#" data-auth="login">Login</a></div></div></div>';
    $$('[data-auth]', view).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    return true;
  }
  var NAVMAP = { dashboard: '', wall: 'offerwalls', quests: 'earn', videos: 'earn', games: 'earn', apps: 'earn', checkin: 'earn', promo: 'earn', refer: '', referrals: '', cashout: '', shop: '', account: '', contests: '' };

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
    var left = me
      ? box('Welcome back, ' + esc(me.username) + '!', '<div class="bb welcome"><div class="ucard"><img src="' + U.avImg(me.username) + '" alt=""><div><b>' + esc(me.username) + '</b><span>Level ' + me.level + '</span></div></div>' +
          '<div class="kv"><span>Balance:</span><b class="y">' + U.usd(me.balance) + '</b></div><div class="kv"><span>Points:</span><b class="y">' + U.c(me.balance) + '</b></div><a class="btn btn-g btn-blk" href="#dashboard">Go to Dashboard</a></div>')
      : box('Free Membership Sign Up', '<form class="f bb signup" id="hj"><label>Username<input type="text" name="username" required maxlength="20" autocomplete="username"></label><label>Email<input type="email" name="email" required autocomplete="email"></label>' +
          '<label>Password<input type="password" name="password" required minlength="6" autocomplete="new-password"></label><label>Confirm<input type="password" name="password2" required autocomplete="new-password"></label>' +
          '<label class="ck"><input type="checkbox" name="agree"><span>I am 16+ and accept the <a href="#help/terms">Terms</a></span></label><p class="msg hidden"></p>' +
          '<button class="btn btn-g btn-blk" type="submit" id="hjb">Join &amp; Get Bonus!</button><span class="muted" style="text-align:center">Already a member? <a href="#" data-auth="login">Login</a></span></form>');
    view.innerHTML = '<div class="home3"><div class="col">' + left +
        box('Why ' + esc(SITE) + '?', '<ul class="checks bb"><li>Fast 24-Hour Payouts</li><li>Low $<span id="wmin">0.25</span> Minimum</li><li><span id="wref">10</span>% Referral Bonus</li><li>Hundreds of Daily Surveys</li><li>Free Daily Bonus &amp; Faucet</li></ul>') + '</div>' +
      '<div class="col"><div class="hero"><div class="tx"><h1>Make money<br>from home</h1><p>The most trusted rewards platform since 2009.<br>100% Free &bull; No Fees.</p><div class="chips"><span>High-Paying Surveys</span><span>Instantly Paid via Crypto &amp; Cash</span></div>' +
        (me ? '' : '<a class="btn btn-g" href="#" data-auth="join" style="margin-top:10px">Start Earning Now</a>') + '</div><img src="images/hero-laptop.svg" alt=""></div>' +
        box('How It Works', '<div class="steps"><div class="step"><div class="num">1</div><b>Register</b><span>Free account in 20 seconds</span></div><div class="step"><div class="num">2</div><b>Complete Tasks</b><span>Surveys, offers, games &amp; videos</span></div><div class="step"><div class="num">3</div><b>Cash Out</b><span>PayPal, crypto &amp; gift cards</span></div></div>') +
        box('Offer Wall Partners', '<div class="partners" id="hpart"><span class="muted">Loading...</span></div>') + '</div>' +
      '<div class="col">' + box('Live Payout Proofs', '<div class="proofs" id="hproof"><div class="pr muted">Loading...</div></div>', '<a href="#proof">all</a>') +
        box('Top Earners Hall of Fame', '<div id="hfame"><p class="muted pad">Loading...</p></div>', '<a href="#contests">more</a>') +
        box('Payment Processors', '<div class="paybadges" id="hpay"></div>') + '</div></div>';
    $$('[data-auth]', view).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    var hj = $('#hj');
    if (hj) hj.onsubmit = function (e) {
      e.preventDefault(); var d = U.fd(hj), b = $('#hjb'), m = $('.msg', hj);
      if (d.password !== d.password2) return U.say(m, 'Passwords don\'t match.');
      if (!d.agree) return U.say(m, 'Please accept the Terms.');
      var ref = ''; try { ref = localStorage.getItem('cb_ref') || ''; } catch (x) {}
      U.busy(b, true);
      api('register', { username: d.username, email: d.email, password: d.password, ref: ref }).then(function (r) { CB.token(r.token); location.href = 'index.html#dashboard'; location.reload(); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
    function fill(st) {
      if (!$('#hproof')) return;
      $('#hjb') && ($('#hjb').innerHTML = 'Join &amp; Get ' + U.usd(st.signupBonus) + ' Bonus!');
      $('#wref').textContent = st.referralPercent;
      var mins = st.rewards.map(function (r) { return r.min; }); if (mins.length) $('#wmin').textContent = (Math.min.apply(null, mins) / U.cpd).toFixed(2);
      $('#hproof').innerHTML = st.withdrawals.slice(0, 4).map(function (w) { return '<div class="pr"><img src="' + U.avImg(w.username) + '" alt=""><div><b>' + esc(w.username) + '</b><small>via ' + esc(w.rewardName.replace(/ \(.*\)| Gift Card| Cash/g, '')) + '</small></div><em>$' + w.usd.toFixed(2) + '</em></div>'; }).join('') || '<div class="pr muted">No payouts yet.</div>';
      $('#hpart').innerHTML = st.walls.slice(0, 6).map(function (w) { return '<div class="ptile"><i style="background:' + esc(w.color || '#3f7fc5') + '">' + esc(String(w.name).charAt(0)) + '</i>' + esc(w.name) + '</div>'; }).join('') || '<span class="muted">Offer walls coming soon.</span>';
      var seenIc = {}; $('#hpay').innerHTML = st.rewards.map(function (r) { return U.payIcon(r.name); }).filter(function (ic) { if (seenIc[ic]) return false; seenIc[ic] = 1; return true; }).slice(0, 9).map(function (ic) { return '<span><img src="' + ic + '" alt=""></span>'; }).join('');
    }
    if (U.stats) fill(U.stats); U.onStats = fill;
    api('leaderboard', { period: 'alltime' }).then(function (lb) {
      $('#hfame') && ($('#hfame').innerHTML = lb.rows.slice(0, 5).map(function (r) { return '<div class="fame"><i class="medal m' + Math.min(r.rank, 4) + '">#' + r.rank + '</i><b>' + esc(U.mask(r.username)) + '</b><em>' + U.usd(r.coins) + '</em></div>'; }).join('') || '<p class="muted pad">No earners yet.</p>');
    }).catch(function () {});
    if (!me && location.hash === '#login') U.authModal('login');
  };

  // =============== DASHBOARD ===============
  function featIcon(w, i) { var colors = ['#3f7fc5', '#43a047', '#d0453c', '#7b4fb3', '#f08c1a', '#0f9d8a']; return '<span class="ic" style="background:' + esc(w.color || colors[i % 6]) + '">' + esc(String(w.name).charAt(0)) + '</span>'; }
  R.dashboard = function () {
    if (needLogin('Dashboard')) return;
    Promise.all([U.refreshMe(), api('dailyGoal'), api('offerwalls')]).then(function (res) {
      var u = me = res[0], g = res[1], walls = res[2], d = U.meData.dash || { pendingUsd: 0, paidUsd: 0 };
      var surveys = walls.filter(function (w) { return w.category === 'surveys' && !w.disabled; }), feat = walls.filter(function (w) { return w.category !== 'surveys' && !w.disabled; }).slice(0, 4);
      var pct = Math.round(g.done / g.need * 100);
      memPage('dashboard',
        '<div class="box"><div class="bb"><div class="dstats"><div class="dstat big"><span>Available Balance</span><b>' + U.usd(u.balance) + '</b></div><div class="dstat"><span>Points</span><b>' + U.c(u.balance) + ' PTS</b></div>' +
          '<div class="dstat"><span>Pending Cash</span><b>$' + d.pendingUsd.toFixed(2) + '</b></div><div class="dstat"><span>Lifetime Cashout</span><b>$' + d.paidUsd.toFixed(2) + '</b></div></div>' +
          '<a class="btn btn-o btn-lg wdbtn" href="#cashout">Request Withdrawal</a></div></div>' +
        box('Daily Goal Progress', '<div class="bb goal"><div class="bar"><div style="width:' + pct + '%"></div></div><p style="margin:6px 0 0"><b class="g">' + pct + '% Completed</b> - ' + g.done + ' of ' + g.need + ' tasks done' +
          (g.coins ? ' for ' + U.usd(g.coins) + ' Daily Bonus!' : '') + ' <span class="muted">(offers, faucet claims &amp; the daily poll count)</span></p>' +
          (g.claimed ? '<p class="msg ok" style="margin-top:6px">Bonus claimed today — come back tomorrow!</p>' : g.ready ? '<button class="btn btn-g" id="gclaim" type="button" style="margin-top:6px">Claim ' + U.usd(g.coins) + ' Bonus</button>' : '') + '<p class="msg hidden" id="gmsg"></p></div>') +
        box('Top Daily Surveys', U.table(['Survey', 'Reward', 'Est. Time', ''], surveys.slice(0, 5).map(function (w, i) {
          return '<tr><td><span class="wdot" style="background:' + esc(w.color) + '"></span>' + esc(w.name) + '</td><td class="pos">' + esc(w.badge || 'Up to $4.00') + '</td><td>' + esc(w.description || ['10 min', '5 min', '15 min'][i % 3]) + '</td><td><a class="btn btn-g btn-xs" href="#wall/' + encodeURIComponent(w.id) + '">Start Survey</a></td></tr>';
        }), 'No survey walls are switched on yet.')) +
        '<div class="two">' + box('Featured Tasks &amp; Offer Walls', '<div class="feat">' + (feat.length ? feat.map(function (w, i) {
            return '<a class="ftile" href="#wall/' + encodeURIComponent(w.id) + '">' + featIcon(w, i) + '<span><b>' + esc(w.name) + (w.description ? ' — ' + esc(w.description) : '') + '</b><em>' + esc(w.badge || 'Earn points') + '</em></span></a>';
          }).join('') : '') + '<a class="ftile" href="#checkin"><span class="ic" style="background:#43a047">F</span><span><b>Daily Faucet</b><em>+' + U.c(u.faucetAmount) + ' pts</em></span></a>' +
          '<a class="ftile" href="#promo"><span class="ic" style="background:#c4920a">P</span><span><b>Promo Codes</b><em>Free points</em></span></a></div>') +
        box('Live Member Shoutbox', '<div id="dshout"></div>', '<a href="#forum">forum</a>') + '</div>');
      U.shoutbox($('#dshout'));
      var gc = $('#gclaim'); if (gc) gc.onclick = function () { U.busy(gc, true); api('claimGoal').then(function (r) { U.me = me = r.user; U.paint(); R.dashboard(); }).catch(function (x) { U.busy(gc, false); U.say('#gmsg', x.message); }); };
    }).catch(fail);
  };

  // =============== EARNING ===============
  function wallCard(w) {
    return '<div class="wall' + (w.disabled ? ' off' : '') + '">' + (w.badge ? '<span class="rib">' + esc(w.badge) + '</span>' : '') +
      '<div class="lb">' + (w.logo ? '<img src="' + esc(w.logo) + '" alt="' + esc(w.name) + '">' : '<b style="color:' + esc(w.color || '#3f7fc5') + '">' + esc(w.name) + '</b>') + '</div>' +
      '<div class="nm">' + esc(w.name) + '</div><div class="ds">' + esc(w.disabled ? 'Temporarily disabled' : (w.description || '')) + '</div>' +
      '<a class="btn btn-g btn-xs" href="#wall/' + encodeURIComponent(w.id) + '">Earn Points</a></div>';
  }
  function wallList(key) {
    var c = CATS[key];
    if (needLogin(c[0])) return;
    api('offerwalls').then(function (walls) {
      var list = c[1] ? walls.filter(function (w) { return c[1].indexOf(w.category || 'offers') >= 0; }) : walls;
      memPage(key, box(c[0], '<div class="bb">' + (U.meData.announcement ? '<div class="banner">' + esc(U.meData.announcement) + '</div>' : '') +
        (list.length ? '<div class="walls">' + list.map(wallCard).join('') + '</div>' : '<p class="muted">Nothing here yet — check back soon!' + (me.role === 'admin' ? ' (Admin → Offerwalls; set the category.)' : '') + '</p>') + '</div>'));
    }).catch(fail);
  }
  R.surveys = function () { wallList('surveys'); }; R.offerwalls = function () { wallList('offerwalls'); }; R.quests = function () { wallList('quests'); };
  R.videos = function () { wallList('videos'); }; R.games = function () { wallList('games'); }; R.apps = function () { wallList('apps'); };
  R.earn = function () {
    if (needLogin('Earn Cash')) return;
    api('offerwalls').then(function (walls) {
      var html = U.meData.announcement ? '<div class="banner">' + esc(U.meData.announcement) + '</div>' : '';
      [['offers', 'Offers & Apps'], ['surveys', 'Surveys'], ['games', 'Games'], ['tasks', 'Paid-To-Click & Tasks'], ['videos', 'Videos']].forEach(function (g) {
        var l = walls.filter(function (w) { return (w.category || 'offers') === g[0]; });
        if (l.length) html += box(g[1], '<div class="bb"><div class="walls">' + l.map(wallCard).join('') + '</div></div>');
      });
      if (!walls.length) html += box('Offer Walls', '<p class="pad muted">No offer walls are switched on yet.</p>');
      html += box(esc(SITE) + ' Exclusive', '<div class="feat"><a class="ftile" href="#checkin"><span class="ic" style="background:#43a047">F</span><span><b>Daily Bonus &amp; Faucet</b><em>Free every hour</em></span></a>' +
        '<a class="ftile" href="#promo"><span class="ic" style="background:#c4920a">P</span><span><b>Promo Codes</b><em>Free points</em></span></a><a class="ftile" href="#refer"><span class="ic" style="background:#3f7fc5">R</span><span><b>Refer Friends</b><em>' + (U.meData.referralPercent || 10) + '% for life</em></span></a>' +
        '<a class="ftile" href="#contests"><span class="ic" style="background:#d0453c">C</span><span><b>Contests</b><em>Daily prizes</em></span></a></div>');
      memPage('earn', html);
    }).catch(fail);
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
        var l = rewards.filter(function (r) { return r.category === c[0] && !(cat.on && c[0] === 'giftcard' && r.crBrand); });
        if (c[0] === 'giftcard' && cat.on) { html += box('Gift Cards <span class="muted" style="font-weight:normal">— hundreds of brands, emailed to you</span>', '<div class="bb" id="gcat"><p class="muted">Loading gift cards...</p></div>'); }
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


  // =============== GIFT CARD CATALOG (live from Cryptorefills) ===============
  var CRAPI = 'https://api.cryptorefills.com', gcCache = {};
  function crGet(cat, path) {
    return fetch(CRAPI + path, { headers: { 'X-Cr-Application': cat.partnerId, 'X-Cr-Version': 'cashblitz-1' } }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function giftCatalog(cat) {
    var el = $('#gcat'), country = cat.countries[0] || 'US', q = '', group = 'all', shown = 36;
    function load() {
      if (gcCache[country]) return draw();
      el.innerHTML = '<p class="muted">Loading gift cards...</p>';
      crGet(cat, '/v2/brands?country_code=' + encodeURIComponent(country)).then(function (b) {
        var seen = {}, list = (b.all_brands || []).filter(function (x) { if (x.kind !== 'giftcard' || x.is_out_of_stock || seen[x.brand]) return false; seen[x.brand] = 1; return /^\$/.test(String(x.min || '')); });
        gcCache[country] = list; draw();
      }).catch(function () { el.innerHTML = '<p class="msg err">Gift cards could not be loaded right now. Please try again in a minute.</p>'; });
    }
    function draw() {
      var all = gcCache[country], cats = {};
      all.forEach(function (x) { cats[x.category] = (cats[x.category] || 0) + 1; });
      var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).slice(0, 8);
      var list = all.filter(function (x) { return (group === 'all' || x.category === group) && (!q || String(x.brand).toLowerCase().indexOf(q) >= 0); });
      el.innerHTML = '<div class="inl" style="margin-bottom:10px;flex-wrap:wrap">' + (cat.countries.length > 1 ? '<select id="gcc">' + cat.countries.map(function (c) { return '<option' + (c === country ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' : '') +
        '<input type="text" id="gcq" placeholder="Search ' + all.length + ' gift cards..." value="' + esc(q) + '" style="flex:1;min-width:180px"></div>' +
        '<div class="tabs" style="margin-bottom:10px;flex-wrap:wrap">' + ['all'].concat(top).map(function (c) { return '<button type="button" data-g="' + esc(c) + '"' + (c === group ? ' class="on"' : '') + '>' + esc(c === 'all' ? 'All' : c.replace(/_/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); })) + '</button>'; }).join('') + '</div>' +
        (list.length ? '<div class="walls">' + list.slice(0, shown).map(function (x, i) {
          return '<div class="wall" data-gi="' + i + '"><div class="lb" style="background:' + esc(x.bg_color || '#fff') + '"><img src="' + esc(x.logo_url) + '" alt="' + esc(x.brand) + '" loading="lazy" style="max-height:44px;max-width:90%"></div><div class="nm">' + esc(x.brand) + '</div><div class="ds">' + esc(x.min) + (x.max && x.max !== x.min ? ' – ' + esc(x.max) : '') + '</div><a class="btn btn-o btn-xs" href="#">Withdraw</a></div>';
        }).join('') + '</div>' + (list.length > shown ? '<div style="text-align:center;margin-top:10px"><button class="btn btn-k" type="button" id="gcm">Show more (' + (list.length - shown) + ')</button></div>' : '') : '<p class="muted">No gift cards match.</p>') +
        '<div class="panel pad hidden" id="gcpick" style="margin-top:10px"></div>';
      var qi = $('#gcq'); qi.oninput = function () { q = qi.value.trim().toLowerCase(); shown = 36; draw(); var n = $('#gcq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
      var cc = $('#gcc'); if (cc) cc.onchange = function () { country = cc.value; q = ''; group = 'all'; load(); };
      $$('[data-g]', el).forEach(function (b) { b.onclick = function () { group = b.getAttribute('data-g'); shown = 36; draw(); }; });
      var more = $('#gcm'); if (more) more.onclick = function () { shown += 36; draw(); };
      $$('[data-gi]', el).forEach(function (t) { $('a', t).onclick = function (e) { e.preventDefault(); $$('.wall', el).forEach(function (x) { x.classList.toggle('sel', x === t); }); pickGift(cat, country, list[Number(t.getAttribute('data-gi'))]); }; });
    }
    load();
  }
  function pickGift(cat, country, brand) {
    var bx = $('#gcpick'); bx.classList.remove('hidden'); bx.innerHTML = '<p class="muted">Loading amounts...</p>'; bx.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    crGet(cat, '/v5/products/country/' + encodeURIComponent(country) + '?family_name=' + encodeURIComponent(brand.family || brand.brand) + '&coin=' + encodeURIComponent(cat.coin) + '&lang=en').then(function (fams) {
      var fam = (fams || []).filter(function (f) { return f.brand === brand.brand; })[0] || (fams || [])[0], opts = [], range = null;
      (fam ? fam.products : []).forEach(function (p) {
        var fv = p.face_value || {}, a = fv.amount || {};
        if (fv.currency_code && fv.currency_code !== 'USD') return;
        if (p.is_dynamic && p.range) range = { min: Math.max(Number(p.range.min), cat.minUsd), max: Math.min(Number(p.range.max), cat.maxUsd) };
        else if (a.price && Number(a.price) >= cat.minUsd && Number(a.price) <= cat.maxUsd) opts.push(Number(a.price));
      });
      if (range && range.min <= range.max) [5, 10, 15, 20, 25, 50, 100].forEach(function (v) { if (v >= range.min && v <= range.max && opts.indexOf(v) < 0) opts.push(v); });
      opts.sort(function (a, b) { return a - b; });
      if (!opts.length && !(range && range.min <= range.max)) { bx.innerHTML = '<p class="msg info">' + esc(brand.brand) + ' is not available in the $' + cat.minUsd + '–$' + cat.maxUsd + ' range right now. Pick another card.</p>'; return; }
      var cpd = U.cpd, sel = opts[0] || range.min;
      function pts(v) { var b = v * cpd; return Math.round(b + b * (cat.feePct || 0) / 100); }
      bx.innerHTML = '<div class="inl" style="gap:12px;margin-bottom:8px"><div style="background:' + esc(brand.bg_color || '#fff') + ';padding:6px 10px;border-radius:3px"><img src="' + esc(brand.logo_url) + '" alt="" style="height:30px"></div><h3 style="margin:0">' + esc(brand.brand) + ' (' + esc(country) + ')</h3></div>' +
        '<div class="denoms">' + opts.map(function (v) { return '<div class="denom" data-v="' + v + '"><b>$' + v + '</b><span>' + U.c(pts(v)) + ' pts</span></div>'; }).join('') + '</div>' +
        (range && range.min <= range.max ? '<div class="inl" style="margin-top:8px"><span class="muted">Other amount ($' + range.min + '–$' + range.max + '):</span><input type="number" id="gcamt" min="' + range.min + '" max="' + range.max + '" step="1" style="width:110px"></div>' : '') +
        '<div class="cost"><div class="sum"><div class="kv"><span>Card value</span><b id="gcv"></b></div><div class="kv" style="border:0"><span>Cost</span><b class="y" id="gct"></b></div></div>' +
        '<div class="f" style="flex:1;min-width:200px"><span class="muted">Emailed to <b>' + esc(me.email) + '</b> and shown in your Withdrawal History, usually within 24 hours.</span><p class="msg hidden" id="gcm2"></p></div>' +
        '<button class="btn btn-o btn-lg" id="gcbuy" type="button">Request Gift Card</button></div>';
      function set(v) { sel = Number(v); $$('.denom', bx).forEach(function (d) { d.classList.toggle('sel', Number(d.getAttribute('data-v')) === sel); }); $('#gcv').textContent = '$' + sel.toFixed(2); $('#gct').textContent = U.c(pts(sel)) + ' pts'; }
      $$('.denom', bx).forEach(function (d) { d.onclick = function () { var c = $('#gcamt'); if (c) c.value = ''; set(d.getAttribute('data-v')); }; });
      var ca = $('#gcamt'); if (ca) ca.oninput = function () { var v = Math.round(Number(ca.value)); if (v >= range.min && v <= range.max) set(v); };
      set(sel);
      $('#gcbuy').onclick = function () {
        var b = this; if (!confirm('Request a $' + sel + ' ' + brand.brand + ' gift card for ' + U.c(pts(sel)) + ' points?')) return;
        U.busy(b, true);
        api('withdraw', { reward: 'cryptorefills', brand: brand.brand, country: country, usd: sel }).then(function (x) {
          U.me = me = x.user; U.paint(); R.cashout(); setTimeout(function () { alert('Request sent! Your ' + brand.brand + ' gift card will be emailed to you and shown in Withdrawal History.'); }, 60);
        }).catch(function (x) { U.busy(b, false); U.say('#gcm2', x.message); });
      };
    }).catch(function () { bx.innerHTML = '<p class="msg err">Could not load amounts. Try again.</p>'; });
  }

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
      function kv(rows) { return rows.map(function (k) { return '<div class="kv"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join(''); }
      var tabs = [['withdrawals', 'Withdrawals'], ['completed', 'Completed Offers'], ['held', 'Held Offers'], ['chargebacks', 'Chargebacks']];
      var tables = {
        withdrawals: U.table(['ID', 'Method', 'Points', 'Status', 'Date', 'Reference'], w.map(function (x) { return '<tr><td class="mono">' + esc(x.id.slice(-8)) + '</td><td>' + esc(x.rewardName) + '</td><td>' + U.c(x.coins) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.date(x.requested) + '</td><td>' + U.payRef(x) + '</td></tr>'; }), 'No withdrawals yet.'),
        completed: U.table(['Offer', 'Points', 'Status', 'Date'], o.completed.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.coin(x.amount) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No completed offers yet.'),
        held: U.table(['Offer', 'Points', 'Status', 'Date'], o.held.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.c(x.amount) + '</td><td>' + U.bd('Pending', 'On hold') + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No offers on hold.'),
        chargebacks: U.table(['Offer', 'Points', 'Date'], o.chargebacks.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.coin(x.amount) + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No chargebacks. Nice!')
      };
      memPage('account', '<div class="two">' + box('Profile', '<div class="bb">' + kv([['Username', esc(u.username)], ['Balance', U.usd(u.balance) + ' (' + U.c(u.balance) + ' pts)'], ['Total earned', U.c(u.lifetime) + ' pts'], ['Member since', U.date(u.joined)], ['Referred by', esc(u.referrer || '—')], ['User ID', '<span class="mono">' + esc(u.id) + '</span>']]) +
          '<div style="margin-top:8px"><div class="inl" style="justify-content:space-between"><b class="y">Level ' + u.level + '</b><span class="muted">' + U.c(Math.max(0, u.nextLevelAt - u.lifetime)) + ' pts to level ' + (u.level + 1) + '</span></div><div class="bar" style="margin-top:4px"><div style="width:' + u.levelPct + '%"></div></div></div></div>') +
        box('Referral Program', '<div class="bb">' + kv([['Referral code', esc(u.refCode)], ['Users referred', o.referred], ['Referral earnings', U.c(o.referralEarned) + ' pts'], ['Commission', (U.meData.referralPercent || 10) + '%']]) +
          '<form class="f" id="pf" style="margin-top:8px"><label>Change referral code<div class="inl"><input type="text" name="refCode" value="' + esc(u.refCode) + '" maxlength="20" style="flex:1"><button class="btn btn-b btn-xs" type="submit">Set</button></div></label>' +
          '<label class="switch"><input type="checkbox" id="hl"' + (u.hideLevel ? ' checked' : '') + '> Hide my level in chat</label><p class="msg hidden"></p></form></div>') + '</div>' +
        box('Account Settings', '<form class="f bb" id="acc"><div class="g3"><label>Email<input type="email" name="email" value="' + esc(u.email) + '"></label><label>New password (optional)<input type="password" name="newPassword" autocomplete="new-password"></label><label>Current password<input type="password" name="currentPassword" required autocomplete="current-password"></label></div><div class="inl"><button class="btn btn-b" type="submit">Save Changes</button><p class="msg hidden"></p></div></form>') +
        box('History', tables[tab], '<span class="tabs">' + tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</span>'));
      $$('[data-t]').forEach(function (b) { b.onclick = function () { location.hash = 'account/' + b.getAttribute('data-t'); }; });
      $('#pf').onsubmit = function (e) { e.preventDefault(); var m = $('.msg', this); api('updateProfile', { refCode: this.refCode.value }).then(function (r) { U.me = me = r.user; R.account(tab); }).catch(function (x) { U.say(m, x.message); }); };
      $('#hl').onchange = function () { var m = $('#pf .msg'); api('updateProfile', { hideLevel: this.checked }).then(function (r) { U.me = me = r.user; U.say(m, r.user.hideLevel ? 'Level hidden in chat.' : 'Level shown in chat.', 'ok'); }).catch(function (x) { U.say(m, x.message); }); };
      $('#acc').onsubmit = function (e) { e.preventDefault(); var f = this, b = $('button', f), m = $('.msg', f); U.busy(b, true); api('updateAccount', U.fd(f)).then(function (r) { U.busy(b, false); U.me = me = r.user; f.currentPassword.value = f.newPassword.value = ''; U.say(m, 'Saved!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); }); };
    }).catch(fail);
  };

  // =============== SUPPORT / HELP ===============
  var HELP = {
    earning: ['Earning Points', [
      ['How do I earn?', 'Pick an offer wall (Surveys, Paid-To-Click, Videos, Games or Offers) and complete offers — each shows how many points it pays. You can also claim the hourly faucet, vote in the daily poll, finish the Daily Goal, redeem promo codes, win contests and refer friends.'],
      ['Why are my points on hold?', 'Some networks hold bigger offers for a few days to check for fraud. They show under My Account → Held Offers and are added automatically once approved.'],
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
