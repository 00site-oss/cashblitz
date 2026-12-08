/* CashBlitz member site (index.html) — routes:
 * #home #earn #surveys #offerwalls #games #apps #quests #wall/ID #checkin #promo #refer
 * #contests #shop #cashout #account #help #proof #forum
 */
(function () {
  var U = CB.ui, api = CB.api, $ = U.$, $$ = U.$$, esc = U.esc, I = U.ic;
  var view, me, timers = [];
  var CATS = {
    surveys: { title: 'Paid Surveys', img: 'survey', pill: '+$1.50 – $4.00 avg', cls: '', cat: ['surveys'] },
    games: { title: 'Play Games', img: 'games', pill: 'Up to $25.00', cls: '', cat: ['games'] },
    apps: { title: 'Mobile App Tasks', img: 'apps', pill: '+$2.20 avg', cls: '', cat: ['offers', 'videos'] },
    quests: { title: 'Fast Quests', img: 'quests', pill: '+500 Coins', cls: '', cat: ['tasks'] }
  };

  U.boot('', 'home').then(function (m) {
    me = m; view = $('#view');
    window.addEventListener('hashchange', route);
    window.addEventListener('message', function (e) { if (e.data === 'cb-refresh') U.refreshMe(); });
    route();
  });

  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  function head(title, right) { return '<div class="ph"><h2>' + esc(title) + '</h2>' + (right || '') + '</div>'; }
  function fail(e) { view.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; }
  function needLogin(what) {
    if (me) return false;
    view.innerHTML = head(what) + '<div class="panel pad" style="text-align:center"><p>Create a free account or log in to use this page.</p>' +
      '<div class="inl" style="justify-content:center"><a class="btn btn-g" href="#" data-auth="join">Create account</a><a class="btn btn-k" href="#" data-auth="login">Log in</a></div></div>';
    $$('[data-auth]', view).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); U.authModal(x.getAttribute('data-auth')); }; });
    return true;
  }
  var NAVMAP = { wall: 'offerwalls', earn: 'earn', apps: 'offerwalls', quests: 'offerwalls', proof: 'cashout', refer: 'refer', promo: 'promo' };

  function route() {
    clearTimers(); U.closeModal();
    var parts = (location.hash || '#home').slice(1).split('/'), name = R[parts[0]] ? parts[0] : 'home';
    U.nav(NAVMAP[name] || name);
    view.innerHTML = '<p class="muted">Loading...</p>';
    R[name](parts[1], parts[2]);
    if (name !== 'home') window.scrollTo(0, 0);
  }
  var R = {};

  // ---------- HOME ----------
  function card(key, title, img, pill, provs, href, cls) {
    return '<a class="panel card" href="' + href + '"><img src="images/ic-' + img + '.svg" alt=""><h3>' + esc(title) + '</h3><span class="pill ' + (cls || '') + '">' + pill + '</span><div class="provs">' + provs + '</div></a>';
  }
  function provs(walls, cats) { return walls.filter(function (w) { return cats.indexOf(w.category) >= 0; }).slice(0, 3).map(function (w) { return '<span style="--c:' + esc(w.color) + '">' + esc(w.name) + '</span>'; }).join(''); }
  R.home = function () {
    function draw(st) {
      var walls = (st && st.walls) || [], pct = (st && st.referralPercent) || 10;
      view.innerHTML = '<div class="panel hero"><h1>Earn free crypto, PayPal &amp; gift cards</h1><p>Complete simple tasks, take surveys, and play games to cash out instantly</p>' +
        '<a class="btn btn-g btn-lg" href="' + (me ? '#earn' : '#') + '" id="hstart">START EARNING NOW</a></div>' +
        '<div class="cards">' +
        Object.keys(CATS).map(function (k) { var c = CATS[k]; return card(k, c.title, c.img, c.pill, provs(walls, c.cat), '#' + k, c.cls); }).join('') +
        card('faucet', 'Daily Faucet', 'faucet', 'Claim Free Coins', '<span style="--c:#3fae5a">Every hour</span>', '#checkin') +
        card('refer', 'Refer & Earn', 'refer', pct + '% Lifetime Bonus', '<span style="--c:#4c8fe0">Share your link</span>', '#refer') + '</div>' +
        '<div class="stats4"><div class="panel"><b id="s1">—</b><span>Completed Offers</span></div><div class="panel"><b id="s2">—</b><span>Total Earned</span></div><div class="panel"><b id="s3">—</b><span>Registered Users</span></div><div class="panel"><b id="s4">—</b><span>Online Users</span></div></div>';
      var hs = $('#hstart'); if (!me) hs.onclick = function (e) { e.preventDefault(); U.authModal('join'); };
      if (st) { $('#s1').textContent = U.c(st.completedOffers); $('#s2').textContent = '$' + U.c(st.earnedUsd); $('#s3').textContent = U.c(st.members); $('#s4').textContent = U.c(st.online); }
    }
    draw(U.stats); U.onStats = draw;
    if (!me && location.hash === '#login') U.authModal('login');
  };

  // ---------- OFFERWALL PAGES ----------
  function wallCard(w) {
    return '<div class="panel wall' + (w.disabled ? ' off' : '') + '">' + (w.badge ? '<span class="rib">' + esc(w.badge) + '</span>' : '') +
      '<div class="lb">' + (w.logo ? '<img src="' + esc(w.logo) + '" alt="' + esc(w.name) + '">' : '<b style="color:' + esc(w.color || '#4c8fe0') + '">' + esc(w.name) + '</b>') + '</div>' +
      '<div class="nm">' + esc(w.name) + '</div><div class="ds">' + esc(w.disabled ? 'Temporarily disabled' : (w.description || '')) + '</div>' +
      '<a class="btn btn-g btn-xs" href="#wall/' + encodeURIComponent(w.id) + '">Earn Coins</a></div>';
  }
  function wallPage(title, cats) {
    if (needLogin(title)) return;
    api('offerwalls').then(function (walls) {
      var list = cats ? walls.filter(function (w) { return cats.indexOf(w.category || 'offers') >= 0; }) : walls;
      view.innerHTML = head(title) + (U.meData.announcement ? '<div class="banner">' + esc(U.meData.announcement) + '</div>' : '') +
        (list.length ? '<div class="walls">' + list.map(wallCard).join('') + '</div>' : '<div class="panel pad muted">Nothing here yet — check back soon!' + (me.role === 'admin' ? ' (Add offerwalls in the admin panel.)' : '') + '</div>');
    }).catch(fail);
  }
  R.surveys = function () { wallPage('Paid Surveys', CATS.surveys.cat); };
  R.games = function () { wallPage('Play Games', CATS.games.cat); };
  R.apps = function () { wallPage('Mobile App Tasks', CATS.apps.cat); };
  R.quests = function () { wallPage('Fast Quests', CATS.quests.cat); };
  var GROUPS = [['offers', 'Offers'], ['surveys', 'Surveys'], ['games', 'Games'], ['tasks', 'Tasks & Quests'], ['videos', 'Videos']];
  R.offerwalls = function () {
    if (needLogin('Offerwalls')) return;
    api('offerwalls').then(function (walls) {
      var html = head('Offerwalls') + (U.meData.announcement ? '<div class="banner">' + esc(U.meData.announcement) + '</div>' : '');
      GROUPS.forEach(function (g) { var l = walls.filter(function (w) { return (w.category || 'offers') === g[0]; }); if (l.length) html += '<div class="sh">' + g[1] + '</div><div class="walls">' + l.map(wallCard).join('') + '</div>'; });
      var other = walls.filter(function (w) { return !GROUPS.some(function (g) { return g[0] === (w.category || 'offers'); }); });
      if (other.length) html += '<div class="sh">More</div><div class="walls">' + other.map(wallCard).join('') + '</div>';
      html += '<div class="sh">' + ((window.CB_CONFIG && CB_CONFIG.SITE_NAME) || 'CashBlitz') + ' Exclusive</div><div class="cards">' + card('f', 'Daily Check-in', 'faucet', 'Claim Free Coins', '', '#checkin') + card('p', 'Promo Codes', 'quests', 'Free Coins', '', '#promo', 'gold') + card('r', 'Refer & Earn', 'refer', (U.meData.referralPercent || 10) + '% Lifetime', '', '#refer', 'blue') + '</div>';
      if (!walls.length) html += '<div class="panel pad muted" style="margin-top:10px">No offerwalls are switched on yet.</div>';
      view.innerHTML = html;
    }).catch(fail);
  };
  R.earn = function () {
    if (needLogin('Earn Coins')) return;
    api('offerwalls').then(function (walls) {
      var html = head('Earn Coins') + (U.meData.announcement ? '<div class="banner">' + esc(U.meData.announcement) + '</div>' : '');
      Object.keys(CATS).forEach(function (k) {
        var l = walls.filter(function (w) { return CATS[k].cat.indexOf(w.category || 'offers') >= 0; });
        if (l.length) html += '<div class="sh">' + CATS[k].title + '<a href="#' + k + '">view all</a></div><div class="walls">' + l.map(wallCard).join('') + '</div>';
      });
      html += '<div class="sh">More ways to earn</div><div class="cards">' + card('f', 'Daily Check-in', 'faucet', 'Claim Free Coins', '', '#checkin') + card('p', 'Promo Codes', 'quests', 'Free Coins', '', '#promo', 'gold') + card('r', 'Refer & Earn', 'refer', (U.meData.referralPercent || 10) + '% Lifetime', '', '#refer', 'blue') + '</div>';
      view.innerHTML = html;
    }).catch(fail);
  };
  R.wall = function (id) {
    if (needLogin('Offerwall')) return;
    api('offerwalls').then(function (walls) {
      var w = walls.filter(function (x) { return x.id === id && !x.disabled; })[0];
      if (!w) { view.innerHTML = '<p class="msg err">That offerwall is not available. <a href="#offerwalls">Back</a></p>'; return; }
      view.innerHTML = head(w.name, '<span class="inl"><a class="btn btn-k btn-xs" href="#offerwalls">&larr; All offerwalls</a><a class="btn btn-b btn-xs" target="_blank" rel="noopener" href="' + esc(w.url) + '">Open in new tab</a></span>') +
        (w.embed ? '<iframe class="wallframe" src="' + esc(w.url) + '" title="' + esc(w.name) + '"></iframe>' : '<div class="panel pad" style="text-align:center"><p>This offerwall opens in its own tab.</p><a class="btn btn-g btn-lg" target="_blank" rel="noopener" href="' + esc(w.url) + '">Open ' + esc(w.name) + '</a></div>') +
        '<p class="muted" style="margin-top:8px">Coins are added when the network confirms your completion — usually instantly, some offers take up to 24h.</p>';
      timers.push(setInterval(U.refreshMe, 20000));
    }).catch(fail);
  };

  // ---------- DAILY CHECK-IN (faucet + poll) ----------
  R.checkin = function () {
    if (needLogin('Daily Check-in')) return;
    Promise.all([U.refreshMe(), api('poll')]).then(function (res) {
      var u = me = res[0];
      view.innerHTML = head('Daily Check-in') + '<div class="g2"><div class="panel pad faucet"><img src="images/ic-faucet.svg" alt="" width="70"><h3>Daily Faucet</h3><div class="big">+' + U.c(u.faucetAmount) + '</div>' +
        '<div class="muted">coins every ' + U.meData.faucetMinutes + ' minutes · bigger at higher levels (you are level ' + u.level + ')</div><div class="timer" id="ft"></div>' +
        '<button class="btn btn-g btn-lg" id="fb" type="button">Claim Free Coins</button><p class="msg hidden" id="fm" style="margin-top:10px"></p></div>' +
        '<div class="panel pad" id="poll"></div></div>';
      var b = $('#fb');
      function tick() { var left = me.faucetReadyAt - Date.now(); b.disabled = left > 0; $('#ft').textContent = left > 0 ? 'Next claim in ' + U.dur(left) : 'Ready to claim!'; }
      tick(); timers.push(setInterval(tick, 1000));
      b.onclick = function () { b.disabled = true; api('faucet').then(function (r) { U.me = me = r.user; U.paint(); U.say('#fm', '+' + U.c(r.coins) + ' coins added!', 'ok'); tick(); }).catch(function (x) { U.say('#fm', x.message); tick(); }); };
      drawPoll(res[1]);
    }).catch(fail);
  };
  function drawPoll(p) {
    var el = $('#poll'); if (!el) return;
    var body = p.voted != null ? p.options.map(function (o, i) { return '<div style="margin:6px 0"><div class="inl" style="justify-content:space-between"><span>' + esc(o.label) + (p.voted === i ? ' <b class="g">&#10003;</b>' : '') + '</span><span class="muted">' + o.pct + '%</span></div><div class="bar"><div style="width:' + o.pct + '%"></div></div></div>'; }).join('') + '<p class="muted" style="margin-top:8px">Thanks for voting! A new poll opens tomorrow.</p>'
      : '<form class="f" id="pf">' + p.options.map(function (o, i) { return '<label class="ck"><input type="radio" name="c" value="' + i + '"> ' + esc(o.label) + '</label>'; }).join('') + '<div><button class="btn btn-g" type="submit">Vote' + (p.coins ? ' (+' + p.coins + ' coins)' : '') + '</button></div><p class="msg hidden"></p></form>';
    el.innerHTML = '<h3 style="margin-bottom:4px">Daily Bonus Poll</h3><p class="muted">' + esc(p.question) + '</p>' + body;
    var f = $('#pf'); if (f) f.onsubmit = function (e) {
      e.preventDefault(); var c = $('input:checked', f); if (!c) return U.say($('.msg', f), 'Pick an answer first.');
      api('pollVote', { choice: c.value }).then(function (r) { U.me = me = r.user; U.paint(); drawPoll(r); }).catch(function (x) { U.say($('.msg', f), x.message); });
    };
  }

  // ---------- PROMO / REFER ----------
  R.promo = function () {
    if (needLogin('Promo Codes')) return;
    view.innerHTML = head('Promo Codes') + '<div class="panel pad" style="max-width:520px"><p>Promo codes are posted in chat, on our socials and during giveaways. Each code works once per account.</p>' +
      '<form class="inl" id="pf"><input type="text" name="code" maxlength="24" placeholder="Enter promo code" style="text-transform:uppercase" required><button class="btn btn-y" type="submit">Redeem</button></form><p class="msg hidden" style="margin-top:10px"></p></div>';
    $('#pf').onsubmit = function (e) {
      e.preventDefault(); var b = $('button', this), m = $('.msg', view); U.busy(b, true);
      api('redeemPromo', { code: this.code.value }).then(function (r) { U.busy(b, false); U.me = me = r.user; U.paint(); U.say(m, '+' + U.c(r.coins) + ' coins added to your balance!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
  };
  R.refer = function () {
    if (needLogin('Refer Friends')) return;
    api('referrals').then(function (r) {
      var link = U.siteBase() + 'index.html?ref=' + encodeURIComponent(me.refCode || me.username);
      view.innerHTML = head('Refer Friends') + '<div class="panel pad"><p>Earn <b class="g">' + r.percent + '%</b> of every offer your friends complete — for life, at no cost to them.</p>' +
        '<div class="inl"><input type="text" readonly value="' + esc(link) + '" id="rl"><button class="btn btn-g" type="button" id="cp">Copy link</button></div>' +
        '<div class="stats4" style="margin-top:12px"><div class="panel"><b>' + r.list.length + '</b><span>Referrals</span></div><div class="panel"><b>' + U.c(r.total) + '</b><span>Coins earned</span></div><div class="panel"><b>' + U.usd(r.total) + '</b><span>Value</span></div><div class="panel"><b>' + r.percent + '%</b><span>Commission</span></div></div></div>' +
        '<div class="sh">My referrals</div><div class="panel">' + U.table(['Member', 'Joined', 'Level', 'You earned'], r.list.map(function (x) { return '<tr><td>' + esc(x.username) + '</td><td>' + U.date(x.joined) + '</td><td>' + U.lvl(x.level) + '</td><td>' + U.coin(x.earned) + '</td></tr>'; }), 'No referrals yet — share your link!') + '</div>';
      $('#cp').onclick = function () { $('#rl').select(); try { document.execCommand('copy'); this.textContent = 'Copied!'; } catch (e) {} };
    }).catch(fail);
  };

  // ---------- CONTESTS ----------
  R.contests = function (period) {
    period = period || 'daily';
    api('leaderboard', { period: period }).then(function (lb) {
      var tabs = '<div class="tabs">' + [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['alltime', 'All Time']].map(function (p) { return '<button type="button" data-p="' + p[0] + '"' + (p[0] === period ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>';
      var r = lb.rows;
      function pod(x, cls) { return x ? '<div class="panel pod ' + cls + '">' + U.av(x.username) + '<h3>' + esc(x.username) + '</h3><div class="rk">#' + x.rank + ' · ' + U.c(x.coins) + ' coins</div>' + (x.prize ? '<span class="pill gold" style="margin-top:6px">+' + U.c(x.prize) + ' prize</span>' : '') + '</div>' : '<div></div>'; }
      view.innerHTML = head('Contests', tabs) +
        (period === 'alltime' ? '<p class="muted">All-time offerwall earnings.</p>' : '<p class="muted">Ends in <b class="y" id="lbt"></b>' + (lb.mine ? ' · You are <b class="g">#' + lb.mine.rank + '</b> with ' + U.c(lb.mine.coins) + ' coins' : '') + '. Only offerwall coins count.</p>') +
        (r.length ? '<div class="podium">' + pod(r[1], 'p2') + pod(r[0], 'p1') + pod(r[2], 'p3') + '</div>' : '') +
        '<div class="panel">' + U.table(['#', 'Member', 'Coins earned', 'Prize'], r.map(function (x) { return '<tr><td>' + x.rank + '</td><td>' + esc(x.username) + '</td><td>' + U.c(x.coins) + '</td><td>' + (x.prize ? '<span class="g">+' + U.c(x.prize) + '</span>' : '—') + '</td></tr>'; }), 'Nobody on the board yet — complete an offer to take 1st place!') + '</div>' +
        (lb.previous.length ? '<div class="sh">Previous winners</div><div class="panel">' + U.table(['#', 'Member', 'Coins', 'Prize'], lb.previous.map(function (x) { return '<tr><td>' + x.rank + '</td><td>' + esc(x.username) + '</td><td>' + U.c(x.coins) + '</td><td>' + (x.prize ? U.c(x.prize) : '—') + '</td></tr>'; })) + '</div>' : '');
      $$('[data-p]').forEach(function (b) { b.onclick = function () { location.hash = 'contests/' + b.getAttribute('data-p'); }; });
      if (period !== 'alltime') { var t = function () { var el = $('#lbt'); if (el) el.textContent = U.dur(lb.end - Date.now()); }; t(); timers.push(setInterval(t, 1000)); }
    }).catch(fail);
  };

  // ---------- SHOP ----------
  var RCAT = [['crypto', 'Crypto'], ['cash', 'Cash'], ['giftcard', 'Gift Cards']];
  R.shop = function () {
    var load = me ? api('rewards') : Promise.resolve(((U.stats || {}).rewards || []).map(function (r, i) { return { id: 'g' + i, name: r.name, category: r.category, color: r.color, logo: r.logo, minCoins: r.min, feeCoins: 0, denoms: [], active: true }; }));
    load.then(function (rewards) {
      var html = head('Shop', me ? '<span class="muted">Balance: <b class="y">' + U.c(me.balance) + ' coins</b> (' + U.usd(me.balance) + ')</span>' : '');
      RCAT.forEach(function (c) {
        var l = rewards.filter(function (r) { return r.category === c[0]; });
        if (l.length) html += '<div class="sh">' + c[1] + '</div><div class="walls">' + l.map(function (r) {
          return '<div class="panel wall' + (r.active ? '' : ' off') + '" data-rw="' + esc(r.id) + '"><div class="lb"><img src="' + esc(r.logo || U.payIcon(r.name)) + '" alt="" style="height:40px"></div><div class="nm">' + esc(r.name) + '</div>' +
            '<div class="ds">from ' + U.usd(r.denoms[0] || r.minCoins) + (r.feeCoins ? ' · fee ' + U.c(r.feeCoins) : ' · no fee') + (r.instant ? '<br><span class="y">&#9889; Instant · Lv ' + ((U.meData.instant || {}).level || 5) + '+</span>' : '') + '</div><a class="btn btn-g btn-xs" href="#">' + (r.active ? 'Redeem' : 'Unavailable') + '</a></div>';
        }).join('') + '</div><div class="panel pad hidden" data-pick="' + c[0] + '" style="margin-top:12px"></div>';
      });
      view.innerHTML = html;
      $$('[data-rw]').forEach(function (t) {
        $('a', t).onclick = function (e) {
          e.preventDefault(); if (!me) return U.authModal('join');
          $$('.wall').forEach(function (x) { x.classList.toggle('sel', x === t); });
          picker(rewards.filter(function (r) { return r.id === t.getAttribute('data-rw'); })[0]);
        };
      });
    }).catch(fail);
  };
  function picker(r) {
    $$('[data-pick]').forEach(function (p) { p.classList.add('hidden'); p.innerHTML = ''; });
    var box = $('[data-pick="' + r.category + '"]'); box.classList.remove('hidden');
    var opts = r.denoms.length ? r.denoms : [1, 2, 5, 10].map(function (k) { return r.minCoins * k; }), sel = opts[0];
    var ins = U.meData.instant || {}, insNote = '';
    if (r.instant) insNote = me.level >= ins.level
      ? '<p class="msg ok" style="margin-bottom:10px">&#9889; <b>Instant payout:</b> sent straight to your wallet in minutes — the transaction hash shows in Cash Out. (Up to $' + ins.maxUsd + ' per cashout.)</p>'
      : '<p class="msg info" style="margin-bottom:10px">&#9889; Instant crypto payouts unlock at <b>level ' + ins.level + '</b> (you are level ' + me.level + '). Until then, crypto cashouts are reviewed and sent manually.</p>';
    box.innerHTML = '<h3 style="margin-bottom:10px">' + esc(r.name) + '</h3>' + insNote + '<div class="denoms">' + opts.map(function (d) { return '<div class="denom" data-d="' + d + '"><b>' + U.usd(d) + '</b><span>' + U.c(d) + ' coins</span></div>'; }).join('') + '</div>' +
      (r.denoms.length ? '' : '<div class="inl" style="margin-top:10px"><span class="muted">Custom amount (coins):</span><input type="number" id="camt" min="' + r.minCoins + '" step="1" style="width:140px"></div>') +
      '<div class="cost"><div class="sum"><div class="kv"><span>Value</span><b id="cv"></b></div><div class="kv"><span>Fee</span><b>' + U.c(r.feeCoins) + ' coins</b></div><div class="kv" style="border:0"><span>Total cost</span><b class="y" id="ct"></b></div></div>' +
      '<div class="f" style="flex:1;min-width:220px">' + (r.field ? '<label>' + esc(r.field) + '<input type="text" id="addr" required></label>' : '<span class="muted">Your code appears under Cash Out (and in your notifications).</span>') + '<p class="msg hidden" id="pm"></p></div>' +
      '<button class="btn btn-g btn-lg" id="buy" type="button">Withdraw</button></div>';
    function set(v) { sel = Number(v); $$('.denom', box).forEach(function (d) { d.classList.toggle('sel', Number(d.getAttribute('data-d')) === sel); }); $('#cv').textContent = U.c(sel) + ' coins (' + U.usd(sel) + ')'; $('#ct').textContent = U.c(sel + r.feeCoins) + ' coins'; }
    $$('.denom', box).forEach(function (d) { d.onclick = function () { var c = $('#camt'); if (c) c.value = ''; set(d.getAttribute('data-d')); }; });
    var ca = $('#camt'); if (ca) ca.oninput = function () { if (Number(ca.value)) set(ca.value); };
    set(sel);
    $('#buy').onclick = function () {
      var b = this, addr = $('#addr');
      if (!confirm('Withdraw ' + U.usd(sel) + ' as ' + r.name + ' for ' + U.c(sel + r.feeCoins) + ' coins?')) return;
      U.busy(b, true);
      api('withdraw', { reward: r.id, coins: sel, address: addr ? addr.value : '' }).then(function (x) {
        U.me = me = x.user; U.paint(); location.hash = 'cashout';
        var w = x.withdrawal, msg = w.txHash ? 'Sent! Transaction hash: ' + w.txHash : x.processing ? 'Sending now! The transaction hash will appear in Cash Out within a few minutes.' : x.instant ? 'Done! Your code is shown under Cash Out.' : 'Request sent! You\'ll get a notification when it\'s processed.' + (x.instantMsg ? ' (' + x.instantMsg + ')' : '');
        setTimeout(function () { alert(msg); }, 60);
      }).catch(function (x) { U.busy(b, false); U.say('#pm', x.message); });
    };
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ---------- CASH OUT (history) ----------
  R.cashout = function () {
    if (needLogin('Cash Out')) return;
    Promise.all([U.refreshMe(), api('myWithdrawals')]).then(function (res) {
      var u = me = res[0], w = res[1], pend = w.filter(function (x) { return x.status === 'Pending' || x.status === 'Processing'; });
      if (w.some(function (x) { return x.status === 'Processing'; })) timers.push(setInterval(function () {
        api('syncMyPayouts').then(function (l) { if (!l.some(function (x) { return x.status === 'Processing'; })) R.cashout(); }).catch(function () {});
      }, 20000));
      view.innerHTML = head('Withdraw Rewards', '<a class="btn btn-g" href="#shop">Browse rewards</a>') +
        ((U.meData.instant || {}).on ? '<p class="msg ' + (u.level >= U.meData.instant.level ? 'ok' : 'info') + '" style="margin-bottom:12px">&#9889; Instant crypto cashouts ' + (u.level >= U.meData.instant.level ? '<b>unlocked</b> — crypto rewards are sent automatically and show a transaction hash.' : 'unlock at <b>level ' + U.meData.instant.level + '</b>. You are level ' + u.level + '.') + '</p>' : '') +
        '<div class="stats4" style="margin-top:0"><div class="panel"><b>' + U.c(u.balance) + '</b><span>Balance (coins)</span></div><div class="panel"><b>' + U.usd(u.balance) + '</b><span>Value</span></div><div class="panel"><b>' + pend.length + '</b><span>Pending</span></div><div class="panel"><b>' + w.filter(function (x) { return x.status === 'Paid'; }).length + '</b><span>Paid</span></div></div>' +
        '<div class="sh">My withdrawals</div><div class="panel">' + U.table(['Date', 'Reward', 'Coins', 'Value', 'Status', 'Details'], w.map(function (x) {
          return '<tr><td>' + U.dt(x.requested) + '</td><td>' + esc(x.rewardName) + '</td><td>' + U.c(x.coins) + '</td><td>$' + x.usd.toFixed(2) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.payRef(x) + '</td></tr>';
        }), 'No withdrawals yet. <a href="#shop">Pick a reward</a>') + '</div>';
    }).catch(fail);
  };
  R.proof = function () {
    var st = U.stats;
    if (!st) { api('publicStats').then(function (s) { U.stats = s; R.proof(); }).catch(fail); return; }
    view.innerHTML = head('Proof of Payments') + '<div class="panel">' + U.table(['Date', 'Member', 'Method', 'Amount'], st.withdrawals.map(function (w) {
      return '<tr><td>' + U.date(w.date) + '</td><td>' + esc(w.username) + '</td><td><img src="' + U.payIcon(w.rewardName) + '" alt="" style="width:20px;vertical-align:-5px"> ' + esc(w.rewardName) + '</td><td class="pos">$' + w.usd.toFixed(2) + '</td></tr>';
    }), 'No payouts yet.') + '</div>';
  };

  // ---------- ACCOUNT (profile) ----------
  R.account = function (tab) {
    if (needLogin('My Account')) return;
    tab = tab || 'withdrawals';
    Promise.all([U.refreshMe(), api('myOffers'), api('myWithdrawals')]).then(function (res) {
      var u = me = res[0], o = res[1], w = res[2];
      var link = U.siteBase() + 'index.html?ref=' + encodeURIComponent(u.refCode || u.username);
      function kv(rows) { return rows.map(function (k) { return '<div class="kv"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join(''); }
      var tabs = [['withdrawals', 'Withdrawals'], ['completed', 'Completed Offers'], ['held', 'Held Offers'], ['chargebacks', 'Chargebacks']];
      var tables = {
        withdrawals: U.table(['ID', 'Type', 'Coins', 'Status', 'Date', 'Payment Reference'], w.map(function (x) { return '<tr><td class="mono">' + esc(x.id.slice(-8)) + '</td><td>' + esc(x.rewardName) + '</td><td>' + U.c(x.coins) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.date(x.requested) + '</td><td>' + U.payRef(x) + '</td></tr>'; }), 'No withdrawals yet.'),
        completed: U.table(['Offer', 'Coins', 'Status', 'Date'], o.completed.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.coin(x.amount) + '</td><td>' + U.bd(x.status) + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No completed offers yet.'),
        held: U.table(['Offer', 'Coins', 'Status', 'Date'], o.held.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.c(x.amount) + '</td><td>' + U.bd('Pending', 'On hold') + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No offers on hold.'),
        chargebacks: U.table(['Offer', 'Coins', 'Date'], o.chargebacks.map(function (x) { return '<tr><td>' + esc(x.description) + '</td><td>' + U.coin(x.amount) + '</td><td>' + U.dt(x.date) + '</td></tr>'; }), 'No chargebacks. Nice!')
      };
      view.innerHTML = head('Your Profile') +
        '<div class="g2"><div class="panel pad"><div class="inl" style="margin-bottom:8px">' + U.av(u.username) + '<div><h3>' + esc(u.username) + '</h3><span class="muted">Member since ' + U.date(u.joined) + '</span></div></div>' +
          kv([['Balance', U.c(u.balance) + ' coins'], ['Total Earned', U.c(u.lifetime) + ' coins'], ['User ID', '<span class="mono">' + esc(u.id) + '</span>'], ['Email', esc(u.email)]]) + '</div>' +
        '<div class="panel pad"><h3 style="text-align:center;margin-bottom:6px;color:#e3b341">Referral Program</h3>' +
          kv([['Referred By', esc(u.referrer || 'No one')], ['Referral Earnings', U.c(o.referralEarned) + ' coins'], ['Users Referred', o.referred], ['Your Referral Code', esc(u.refCode)], ['Referral Percentage', (U.meData.referralPercent || 10) + '%']]) +
          '<div class="inl" style="margin-top:8px"><input type="text" readonly value="' + esc(link) + '" id="rl"><button class="btn btn-g btn-xs" type="button" id="cp">Copy</button></div></div></div>' +
        '<div class="panel pad" style="margin-top:12px"><div class="lvbar"><span>Level ' + u.level + '</span><small>Coins required for next level: <b class="y">' + U.c(Math.max(0, u.nextLevelAt - u.lifetime)) + '</b></small><span>Level ' + (u.level + 1) + '</span></div><div class="bar"><div style="width:' + u.levelPct + '%"></div></div></div>' +
        '<div class="g2" style="margin-top:12px"><form class="panel pad f" id="pf"><h3>Profile settings</h3><label>Referral code<div class="inl"><input type="text" name="refCode" value="' + esc(u.refCode) + '" maxlength="20" style="flex:1"><button class="btn btn-b" type="submit">Set Code</button></div></label>' +
          '<label class="switch"><input type="checkbox" id="hl"' + (u.hideLevel ? ' checked' : '') + '> Hide my level in chat</label><p class="msg hidden"></p></form>' +
        '<form class="panel pad f" id="acc"><h3>Account settings</h3><label>Email<input type="email" name="email" value="' + esc(u.email) + '"></label><label>New password (optional)<input type="password" name="newPassword" autocomplete="new-password"></label>' +
          '<label>Current password<input type="password" name="currentPassword" required autocomplete="current-password"></label><div><button class="btn btn-b" type="submit">Save changes</button></div><p class="msg hidden"></p></form></div>' +
        '<div class="sh"><span class="tabs">' + tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</span></div>' +
        '<div class="panel">' + tables[tab] + '</div>';
      $$('[data-t]').forEach(function (b) { b.onclick = function () { location.hash = 'account/' + b.getAttribute('data-t'); }; });
      $('#cp').onclick = function () { $('#rl').select(); try { document.execCommand('copy'); this.textContent = 'Copied!'; } catch (e) {} };
      $('#pf').onsubmit = function (e) {
        e.preventDefault(); var m = $('.msg', this);
        api('updateProfile', { refCode: this.refCode.value }).then(function (r) { U.me = me = r.user; R.account(tab); }).catch(function (x) { U.say(m, x.message); });
      };
      $('#hl').onchange = function () { var m = $('#pf .msg'); api('updateProfile', { hideLevel: this.checked }).then(function (r) { U.me = me = r.user; U.say(m, r.user.hideLevel ? 'Your level is hidden in chat.' : 'Your level is shown in chat.', 'ok'); }).catch(function (x) { U.say(m, x.message); }); };
      $('#acc').onsubmit = function (e) {
        e.preventDefault(); var f = this, b = $('button', f), m = $('.msg', f); U.busy(b, true);
        api('updateAccount', U.fd(f)).then(function (r) { U.busy(b, false); U.me = me = r.user; f.currentPassword.value = f.newPassword.value = ''; U.say(m, 'Saved!', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
      };
    }).catch(fail);
  };

  // ---------- FORUM (community board = full-page chat) ----------
  R.forum = function () {
    function draw(l) {
      var box = $('#fbox'); if (!box) return;
      box.innerHTML = l.slice().reverse().map(function (m) {
        return '<div class="cm" style="padding:8px 0;border-bottom:1px solid var(--line)">' + U.av(m.username) + '<div style="min-width:0"><b>' + esc(m.username) + '</b> ' + (m.admin ? '<span class="role">Owner</span>' : (m.level ? U.lvl(m.level) : '')) +
          ' <span class="muted">' + U.ago(m.date) + '</span><div>' + esc(m.message) + '</div></div></div>';
      }).join('') || '<p class="muted">No posts yet. Start the conversation!</p>';
    }
    view.innerHTML = head('Community Forum') + '<div class="panel pad">' +
      (me ? '<form class="inl" id="ff" style="margin-bottom:10px"><input type="text" maxlength="200" placeholder="Share a tip, ask a question..." style="flex:1"><button class="btn btn-g" type="submit">Post</button></form>' : '<p class="muted">Log in to post. Be friendly — no begging, spam or referral links.</p>') +
      '<div id="fbox"><p class="muted">Loading...</p></div></div>';
    var f = $('#ff'); if (f) f.onsubmit = function (e) { e.preventDefault(); var i = $('input', f); if (!i.value.trim()) return; api('chatSend', { message: i.value }).then(function (l) { i.value = ''; draw(l); }).catch(U.err); };
    api('chatList').then(draw).catch(fail);
    timers.push(setInterval(function () { if (!document.hidden) api('chatList').then(draw).catch(function () {}); }, 15000));
  };

  // ---------- HELP ----------
  var HELP = {
    earning: ['Earning Coins', [
      ['How do I earn coins?', 'Open Offerwalls (or Surveys / Play Games) and pick a wall. Complete surveys, install and play apps or games, or do small tasks — each one shows how many coins it pays. You can also claim the Daily Check-in faucet, vote in the daily poll, redeem promo codes, win contests and refer friends.'],
      ['Why are my coins on hold?', 'Some networks hold bigger offers for a few days to check for fraud. They show under Your Profile → Held Offers and are added automatically once approved.'],
      ['Why didn\'t my coins credit?', 'Most offers credit within minutes, some take up to 24 hours. Follow every step, use a new account for app offers, and turn off ad-blockers and VPNs. Still missing? See Contacting Offerwalls.'],
      ['Why do I not get any surveys?', 'Surveys depend on your country, age and profile answers. Fill out the profile questions inside each survey wall honestly — screening out is normal, so try several walls.']]],
    withdrawing: ['Withdrawing Coins', [
      ['How do I withdraw?', 'Go to Shop, pick a reward, choose an amount and press Withdraw. The coins (plus any fee) leave your balance straight away.'],
      ['How long does it take?', 'Gift cards in stock are delivered instantly. Crypto and PayPal are usually sent within a few hours (max 48h). You get a notification when it\'s done.'],
      ['Why was my withdrawal denied?', 'Usually because of multiple accounts, VPN/proxy use or reversed offers. Denied coins go back to your balance unless fraud was found.']]],
    website: ['Website Issues', [
      ['The page isn\'t loading', 'Refresh (Ctrl+F5 on a computer, pull down on a phone), turn off ad-blockers for this site and try another browser.'],
      ['I forgot my password', 'Send a message in Contacting Support with your username and email — we\'ll reset it.']]],
    offerwalls: ['Contacting Offerwalls', [
      ['How do I contact an offerwall?', 'Open the offerwall and look for its Support / Help / Missing Reward button. Send your User ID (shown on Your Profile) and proof, such as a screenshot of the completed step. Only the offerwall can see your completion.']]],
    support: ['Contacting Support', []],
    terms: ['Terms of Service', [['Terms', 'TEMPLATE — replace [BRACKETED] text before launch. You must be 16+. One account per person, household and device. VPNs, proxies, bots and fake information lead to a ban and loss of coins. Coins have no cash value until redeemed; we may change rates, rewards and minimums. Reversed offers (chargebacks) are removed from your balance. We may review, hold or deny withdrawals if we suspect fraud. Offers are provided by third-party networks. Contact: [YOUR EMAIL] · [YOUR COMPANY].']]],
    privacy: ['Privacy Policy', [['Privacy', 'We store your username, email, a salted hash of your password, your earnings and payout details to run your account and pay you. Offerwalls receive your user ID, never your email. We never sell your data. Email [YOUR EMAIL] to export or delete it.']]]
  };
  R.help = function (topic, qi) {
    if (topic === 'faq') topic = 'earning';
    topic = HELP[topic] ? topic : 'earning'; qi = Number(qi) || 0;
    var t = HELP[topic], q = t[1][qi] || t[1][0];
    var body = topic === 'support' ? '<h3 style="margin-bottom:6px">Contacting Support</h3><p class="muted">Missing offer coins? Contact the offerwall first — only they can see your completion. For anything else, write to us:</p>' +
        '<form class="f" id="sform"><div class="g2"><input type="text" name="name" placeholder="Your name" required value="' + esc(me ? me.username : '') + '"><input type="email" name="email" placeholder="Email" required value="' + esc(me ? me.email : '') + '"></div>' +
        '<select name="subject"><option>Missing coins</option><option>Withdrawal question</option><option>Account / login</option><option>Report a user</option><option>Other</option></select><textarea name="message" rows="5" placeholder="How can we help?" required></textarea>' +
        '<div><button class="btn btn-g" type="submit">Send message</button></div><p class="msg hidden"></p></form>'
      : (t[1].length > 1 ? '<div class="qbtns">' + t[1].map(function (x, i) { return '<button type="button" data-q="' + i + '"' + (i === qi ? ' class="on"' : '') + '>' + esc(x[0]) + '</button>'; }).join('') + '</div>' : '<h3 style="margin-bottom:6px">' + esc(q[0]) + '</h3>') +
        '<p style="line-height:1.7">' + esc(q[1]) + '</p>';
    view.innerHTML = head('Help') + '<div class="help"><div class="panel menu">' + Object.keys(HELP).map(function (k) { return '<button type="button" data-h="' + k + '"' + (k === topic ? ' class="on"' : '') + '>' + HELP[k][0] + '</button>'; }).join('') + '</div>' +
      '<div class="panel pad">' + body + '</div></div>';
    $$('[data-h]').forEach(function (b) { b.onclick = function () { location.hash = 'help/' + b.getAttribute('data-h'); }; });
    $$('[data-q]').forEach(function (b) { b.onclick = function () { location.hash = 'help/' + topic + '/' + b.getAttribute('data-q'); }; });
    var f = $('#sform'); if (f) f.onsubmit = function (e) {
      e.preventDefault(); var b = $('button', f), m = $('.msg', f); U.busy(b, true);
      api('contact', U.fd(f)).then(function () { U.busy(b, false); f.message.value = ''; U.say(m, 'Sent! We usually reply within 24 hours by email.', 'ok'); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
  };
})();
