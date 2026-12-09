/* CashBlitz compact admin panel */
(function () {
  var U = CB.ui, api = CB.api, $ = U.$, $$ = U.$$, esc = U.esc, T = U.table, box = U.box;
  var pane, P = {}, cur = 'overview';
  var IC = U.ic;
  var MENU = [['overview', 'Dashboard', '', IC.chart], ['users', 'Members', '', IC.users], ['withdrawals', 'Withdrawals', 'pendingCount', IC.wallet], ['payouts', 'Crypto Payouts', '', IC.coins], ['walls', 'Offerwalls', '', IC.list], ['postbacks', 'Postback Log', '', IC.link],
    ['promos', 'Promo Codes', '', IC.tag], ['rewards', 'Rewards & Stock', '', IC.cart], ['leaderboard', 'Contests', '', IC.trophy], ['chat', 'Chat', '', IC.chat], ['tickets', 'Support Tickets', 'openTickets', IC.ticket],
    ['settings', 'Settings', '', IC.gear], ['logs', 'Admin Logs', '', IC.log]];
  var WCATS = ['tasks', 'offers', 'surveys', 'games', 'videos'];

  // ---------- admin login (username + password + optional PIN) ----------
  function loginScreen(msg) {
    document.body.innerHTML = '<div class="alogin"><form class="panel f" id="alf" autocomplete="off"><img src="images/logo.svg" alt="CashBlitz"><h2>Admin Panel Login</h2>' +
      '<label>Username<input type="text" name="username" required autocomplete="username"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label>' +
      '<label>PIN code (if set)<input type="password" name="pin" inputmode="numeric" maxlength="12"></label>' +
      '<p class="msg err' + (msg ? '' : ' hidden') + '">' + esc(msg || '') + '</p><button class="btn btn-g btn-blk" type="submit">Login</button>' +
      '<div class="pow"><a href="index.html">&larr; Back to site</a>' + (CB.isLive ? '' : ' · Demo: admin / admin123 / PIN 123456') + '</div></form></div>';
    $('#alf').onsubmit = function (e) {
      e.preventDefault(); var d = U.fd(this), b = $('button[type=submit]', this), m = $('.msg', this); U.busy(b, true);
      api('adminLogin', d).then(function (r) { CB.token(r.token); location.reload(); }).catch(function (x) { U.busy(b, false); U.say(m, x.message); });
    };
  }
  if (!CB.token()) { loginScreen(); return; }
  U.boot('admin', 'admin').then(function () {
    pane = $('#pane');
    window.addEventListener('hashchange', route);
    menu().catch(function (e) { if (/log in|admin/i.test(e.message)) { CB.token(''); loginScreen(e.message); } }); route();
  }).catch(function (e) { CB.token(''); loginScreen(e && e.message !== 'login' && e.message !== 'admin' ? e.message : ''); });

  function menu() {
    return api('adminStats').then(function (s) {
      $('#amenu').innerHTML = MENU.map(function (m) { var n = m[2] ? s[m[2]] : 0; return '<a href="#' + m[0] + '" data-m="' + m[0] + '"' + (m[0] === cur ? ' class="on"' : '') + '>' + m[3] + m[1] + (n ? '<i>' + n + '</i>' : '') + '</a>'; }).join('') +
        '<a href="index.html">' + IC.home + 'Member site</a><a href="#" id="alo">' + IC.out + 'Log out</a>';
      $('#alo').onclick = function (e) { e.preventDefault(); api('logout').catch(function () {}).then(function () { CB.token(''); location.href = 'admin.html'; }); };
      return s;
    });
  }
  function route() {
    var h = (location.hash || '#overview').slice(1).split('/');
    cur = P[h[0]] ? h[0] : 'overview';
    $$('.modal').forEach(function (m) { m.remove(); });
    $$('[data-m]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-m') === cur); });
    pane.innerHTML = '<p class="muted">Loading...</p>';
    try { P[cur](h[1]); } catch (e) { fail(e); }
  }
  function fail(e) { pane.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; }
  function opts(list, sel) { return list.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  function ulink(name, id) { return '<a href="#" data-user="' + esc(id) + '"><b>' + esc(name) + '</b></a>'; }
  function bindUsers(root) { $$('[data-user]', root || pane).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); userModal(a.getAttribute('data-user')); }; }); }

  // ---------- overview ----------
  P.overview = function () {
    menu().then(function (s) {
      var max = Math.max.apply(null, s.chart.map(function (d) { return d.coins; }).concat([1]));
      pane.innerHTML = '<div class="stat">' +
        [['Members', U.c(s.members), ''], ['New today', s.newToday, ''], ['Online (15m)', s.online, ''], ['Offer coins today', U.c(s.offerCoinsToday), ''], ['Revenue today', '$' + s.revenueToday.toFixed(2), ''],
          ['Pending withdrawals', s.pendingCount + ' · ' + U.usd(s.pendingCoins), s.pendingCount ? 'warn' : ''], ['Total paid', '$' + s.paidUsd.toFixed(2), ''], ['Coins owed (balances)', U.usd(s.owedCoins), 'warn'],
          ['Faucet coins today', U.c(s.faucetCoinsToday), ''], ['Promo coins today', U.c(s.promoCoinsToday), ''], ['Flagged/muted/banned', s.flagged, s.flagged ? 'bad' : ''], ['Open tickets', s.openTickets, s.openTickets ? 'warn' : '']]
          .map(function (x) { return '<div class="' + x[2] + '"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>' +
        box('<span>Offer coins — last 14 days</span>', '<div class="bb" style="padding-bottom:18px"><div class="chart">' + s.chart.map(function (d) {
          var dd = new Date(d.day); return '<div style="height:' + Math.max(1, d.coins / max * 100) + '%" title="' + U.c(d.coins) + ' coins · ' + d.signups + ' signups"><span>' + (dd.getUTCMonth() + 1) + '/' + dd.getUTCDate() + '</span></div>';
        }).join('') + '</div></div>') +
        '<div class="row">' + box('<span>Offerwalls today</span>', T(['Wall', 'Coins credited'], Object.keys(s.walls).map(function (w) { return '<tr><td>' + esc(w) + '</td><td>' + U.c(s.walls[w]) + '</td></tr>'; }), 'No postbacks today.')) +
        box('<span>Latest completions</span>', T(['When', 'Member', 'Offer', 'Coins'], s.recent.map(function (r) { return '<tr><td>' + U.ago(r.date) + '</td><td>' + esc(r.username) + '</td><td>' + esc(r.description) + '</td><td>' + U.coin(r.amount) + '</td></tr>'; }))) + '</div>' +
        (CB.isLive ? '' : '<p class="msg info">Demo mode: everything is stored in this browser. Paste your Apps Script URL in js/config.js to go live.</p>');
    }).catch(fail);
  };

  // ---------- users ----------
  P.users = function () {
    pane.innerHTML = box('<span>Users</span><form class="inl" id="uq"><input type="text" name="q" placeholder="username, email or ID"><select name="status">' + opts([['', 'All'], 'active', 'flagged', 'muted', 'banned', 'admin']) + '</select><button class="btn btn-y btn-xs">Search</button></form>', '<div id="ul"></div>');
    function load() {
      var d = U.fd($('#uq'));
      api('adminUsers', d).then(function (l) {
        $('#ul').innerHTML = T(['User', 'Email', 'Level', 'Balance', 'Lifetime', 'Status', 'Referrer', 'Joined', 'Last seen'], l.map(function (u) {
          return '<tr class="click" data-user="' + esc(u.id) + '"><td><b>' + esc(u.username) + '</b> ' + (u.role === 'admin' ? U.bd('admin') : '') + '</td><td>' + esc(u.email) + '</td><td>' + u.level + '</td><td>' + U.c(u.balance) + '</td><td>' + U.c(u.lifetime) + '</td><td>' + U.bd(u.status) + '</td><td>' + esc(u.referrer || '—') + '</td><td>' + U.date(u.joined) + '</td><td>' + U.ago(u.lastLogin) + '</td></tr>';
        }), 'No users found.');
        bindUsers($('#ul'));
      }).catch(fail);
    }
    $('#uq').onsubmit = function (e) { e.preventDefault(); load(); };
    $('#uq').status.onchange = load;
    load();
  };
  function userModal(id) {
    var m = document.createElement('div'); m.className = 'modal'; document.body.appendChild(m);
    m.onclick = function (e) { if (e.target === m) m.remove(); };
    function draw(d) {
      var u = d.user, t = d.totals;
      m.innerHTML = '<div class="box"><div class="bh"><span>' + esc(u.username) + ' ' + U.lvl(u.level, u.role === 'admin') + ' ' + U.bd(u.status) + '</span><a href="#" id="mx">Close &times;</a></div><div class="bb"><div class="row">' +
        '<div>' + [['User ID', '<span class="mono">' + esc(u.id) + '</span>'], ['Email', esc(u.email)], ['Joined', U.dt(u.joined)], ['Last seen', U.dt(u.lastLogin)], ['Referred by', esc(u.referrer || '—')], ['Balance', U.c(u.balance) + ' (' + U.usd(u.balance) + ')'], ['Lifetime', U.c(u.lifetime)]]
          .map(function (k) { return '<div class="kv"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('') + '</div>' +
        '<div>' + [['Offers', t.offer], ['Faucet', t.faucet], ['Promo', t.promo], ['Referral', t.referral], ['Chargebacks', t.chargeback], ['Withdrawn', t.withdrawn]].map(function (k) { return '<div class="kv"><span>' + k[0] + '</span><b>' + U.c(k[1]) + '</b></div>'; }).join('') +
          '<div class="kv"><span>Referrals</span><b>' + d.referrals.length + '</b></div></div>' +
        '<form class="f" id="uf"><div class="g3"><label>Status<select name="status">' + opts(['active', 'flagged', 'muted', 'banned'], u.status) + '</select></label><label>Role<select name="role">' + opts(['member', 'admin'], u.role) + '</select></label>' +
          '<label>Level (blank = automatic)<input type="number" name="levelOverride" min="1" max="100" value="' + (u.levelOverride || '') + '" placeholder="auto: ' + u.level + '"></label></div>' +
          '<div class="g2"><label>Adjust coins (+/−)<input type="number" name="amount" step="any" placeholder="e.g. 500 or -200"></label><label>Reason<input type="text" name="reason" placeholder="shown to member"></label></div>' +
          '<label>Private admin note<textarea name="note" rows="2">' + esc(u.note) + '</textarea></label><label class="ck"><input type="checkbox" name="resetFaucet"> Reset faucet timer</label>' +
          '<p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Save</button></div></form></div></div>' +
        box('<span>Transactions (latest 60)</span>', T(['Date', 'Type', 'Description', 'Coins', 'Status'], d.tx.map(function (x) { return '<tr><td>' + U.dt(x.date) + '</td><td>' + esc(x.type) + '</td><td>' + esc(x.description) + '</td><td>' + U.coin(x.amount) + '</td><td>' + U.bd(x.status) + '</td></tr>'; }))) +
        '<div class="row">' + box('<span>Withdrawals</span>', T(['Date', 'Reward', 'Coins', 'Status'], d.withdrawals.map(function (w) { return '<tr><td>' + U.date(w.requested) + '</td><td>' + esc(w.rewardName) + '</td><td>' + U.c(w.coins) + '</td><td>' + U.bd(w.status) + '</td></tr>'; }))) +
        box('<span>Referrals</span>', T(['User', 'Lifetime', 'Status'], d.referrals.map(function (r) { return '<tr><td>' + esc(r.username) + '</td><td>' + U.c(r.lifetime) + '</td><td>' + U.bd(r.status) + '</td></tr>'; }))) + '</div></div>';
      $('#mx', m).onclick = function (e) { e.preventDefault(); m.remove(); };
      $('#uf', m).onsubmit = function (e) {
        e.preventDefault(); var f = U.fd(this), b = $('button', this), msg = $('.msg', this);
        if (Number(f.amount) && !confirm('Adjust ' + f.amount + ' coins for ' + u.username + '?')) return;
        f.userId = u.id; U.busy(b, true);
        api('adminUpdateUser', f).then(function (d2) { draw(d2); U.say($('.msg', m), 'Saved.', 'ok'); if (cur === 'users') P.users(); }).catch(function (x) { U.busy(b, false); U.say(msg, x.message); });
      };
    }
    m.innerHTML = '<div class="box"><div class="bb">Loading...</div></div>';
    api('adminUser', { userId: id }).then(draw).catch(function (e) { m.remove(); U.err(e); });
  }

  /* ---- NOWPayments calls made from THIS browser (its IP is the one you whitelist) ---- */
  function myIp() { return fetch('https://api.ipify.org?format=json').then(function (r) { return r.json(); }).then(function (j) { return j.ip; }).catch(function () { return ''; }); }
  function np(prep, method, path, body) {
    return fetch(prep.base + path, { method: method, headers: { 'x-api-key': prep.apiKey, 'Authorization': 'Bearer ' + prep.jwt, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .catch(function () { throw new Error('Could not reach NOWPayments from this browser (check your internet / ad-blocker).'); })
      .then(function (r) { return r.text().then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { j = { message: t }; }
        if (r.status >= 300) {
          var m = String(j.message || j.error || ('HTTP ' + r.status));
          if (/invalid ip/i.test(m)) return myIp().then(function (ip) { throw new Error('NOWPayments refused this device\'s IP address' + (ip ? ' (' + ip + ')' : '') + '.\n\nOpen NOWPayments → Settings → Whitelist IPs → Add ' + (ip || 'this IP') + ', then press Pay again.\n\nNothing was sent.'); });
          throw new Error('NOWPayments ' + method + ' ' + path + ' failed: HTTP ' + r.status + ' — ' + m + '\n\nNothing was recorded; the withdrawal is still Pending.');
        }
        return j; }); });
  }
  function sendFromBrowser(id) {
    if (!CB.isLive) return api('adminSendCrypto', { id: id }).then(function (r) { return r.withdrawal.txHash ? 'Sent! Transaction hash:\n' + r.withdrawal.txHash : 'Payout created.'; });
    return api('adminPreparePayout', { id: id }).then(function (prep) {
      return np(prep, 'POST', '/payout', { withdrawals: [{ address: prep.address, currency: prep.currency, amount: prep.amount }] }).then(function (res) {
        var pid = String(res.id || (res.withdrawals && res.withdrawals[0] && res.withdrawals[0].batch_withdrawal_id) || '');
        if (!pid) throw new Error('NOWPayments did not return a payout ID. Check your NOWPayments dashboard before trying again.');
        return api('adminRecordPayout', { id: id, payoutId: pid, currency: prep.currency, cryptoAmount: prep.amount, wantCode: true }).then(function (rec) {
          var head = 'Payout created: ' + prep.amount + ' ' + prep.currency.toUpperCase() + ' to ' + prep.username + ' (payout ID ' + pid + ').';
          if (!rec.code) return head + '\n\nNo 2FA secret saved — approve it in your NOWPayments dashboard. The transaction hash appears after you press "Sync crypto payouts".';
          return np(prep, 'POST', '/payout/' + pid + '/verify', { verification_code: rec.code }).then(function () {
            return head + '\n\nVerified with 2FA. The transaction hash appears in a minute or two — press "Sync crypto payouts".';
          }, function (e) { return head + '\n\n2FA verify failed: ' + e.message + '\nApprove it in your NOWPayments dashboard within 1 hour.'; });
        });
      });
    });
  }

  /* ---- Cryptorefills gift cards (called from this browser) ---- */
  var CR = 'https://api.cryptorefills.com';
  function cr(info, ip, method, path, body) {
    return fetch(CR + path, { method: method, headers: { 'X-Cr-Application': info.partnerId, 'X-Cr-Version': 'cashblitz-1', 'Content-Type': 'application/json', 'X-Forwarded-For': ip || '' }, body: body ? JSON.stringify(body) : undefined })
      .catch(function () { throw new Error('Could not reach Cryptorefills from this browser (check internet / ad-blocker).'); })
      .then(function (r) { return r.text().then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { j = { detail: t }; }
        if (r.status >= 300) throw new Error('Cryptorefills ' + method + ' ' + path.split('?')[0] + ' failed: HTTP ' + r.status + ' — ' + (j.detail || j.message || j.error || t).toString().slice(0, 300) + '\n\nNothing was bought; the withdrawal is still Pending.');
        return j; }); });
  }
  function pickDenomination(info, ip) {
    return cr(info, ip, 'GET', '/v5/products/country/' + encodeURIComponent(info.country) + '?family_name=' + encodeURIComponent(info.brand) + '&coin=' + encodeURIComponent(info.coin) + '&lang=en').then(function (fams) {
      var fam = (fams || []).filter(function (f) { return String(f.brand).toLowerCase() === String(info.brand).toLowerCase() || String(f.family).toLowerCase() === String(info.brand).toLowerCase(); })[0];
      if (!fam) throw new Error('Cryptorefills has no product called "' + info.brand + '" in ' + info.country + '. Fix the Cryptorefills product name in Rewards & Stock.');
      if (fam.is_out_of_stock) throw new Error(info.brand + ' is out of stock on Cryptorefills right now. Try later or use Mark paid.');
      var v = info.usd, fixed = [];
      for (var i = 0; i < fam.products.length; i++) {
        var p = fam.products[i];
        if (p.is_dynamic && p.range && v >= p.range.min && v <= p.range.max) return { brand: fam.brand, denomination: 'range', product_value: String(v) };
        var price = p.face_value && p.face_value.amount && p.face_value.amount.price;
        if (!p.is_dynamic) { fixed.push(p.denomination); if (Number(price) === v || p.denomination === v + ' USD') return { brand: fam.brand, denomination: p.denomination }; }
      }
      throw new Error('Cryptorefills sells ' + info.brand + ' only as: ' + (fixed.join(', ') || 'other amounts') + '. This request is $' + v + '.\n\nChange the reward\'s fixed amounts in Rewards & Stock to match, or use Mark paid.');
    });
  }
  function buyCard(id) {
    var info, ip, den, body;
    return api('adminGiftOrderInfo', { id: id }).then(function (i) { info = i; return myIp(); }).then(function (x) { ip = x; return pickDenomination(info, ip); }).then(function (d) {
      den = d;
      var del = { brand_name: d.brand, country_code: info.country, denomination: d.denomination, beneficiary_account: info.email };
      if (d.product_value) del.product_value = d.product_value;
      body = { deliveries: [del], payment: { type: 'via', coin: info.coin, network: info.network, payment_via: 'USER_WALLET' }, user: { email: info.email, has_accepted_newsletter: false }, lang: 'en', acquisition: { utm_source: 'cashblitz' } };
      return cr(info, ip, 'POST', '/v5/orders/validations', body);
    }).then(function (v) {
      if (v.problems && v.problems.length) throw new Error('Cryptorefills cannot sell this card: ' + v.problems.map(function (p) { return p.problem + (p.moreDetails ? ' (' + JSON.stringify(p.moreDetails) + ')' : ''); }).join(', ') + '\n\nNothing was bought.');
      if (!confirm('Buy a $' + info.usd + ' ' + den.brand + ' (' + info.country + ') gift card for ' + info.username + '?\n\nIt will be emailed to ' + info.email + '.\nYou pay about ' + v.coin_amount + ' ' + info.coin + ' within 30 minutes.\n\nContinue?')) return null;
      return cr(info, ip, 'POST', '/v5/orders', body);
    }).then(function (o) {
      if (!o) return '';
      var orderId = o.id || o.order_id || (o.order && o.order.id), ot = o.order_token || (o.order && o.order.order_token);
      var wallet = o.wallet_address || (o.payment && o.payment.wallet_address), amt = o.coin_amount || (o.payment && o.payment.coin_amount);
      if (!orderId || !wallet) throw new Error('Cryptorefills created the order but the reply was missing details. Check your Cryptorefills account. Reply: ' + JSON.stringify(o).slice(0, 300));
      return api('adminGiftOrderRecord', { id: id, orderId: orderId, orderToken: ot, wallet: wallet, coinAmount: amt, coin: info.coin, network: info.network }).then(function () {
        var manual = 'Order ' + orderId + ' created.\n\nPay EXACTLY ' + amt + ' ' + info.coin + ' (' + info.network + ') to:\n' + wallet + '\n\nwithin 30 minutes. The card is delivered as soon as the payment confirms; press "Sync crypto payouts" to show the code.';
        if (info.npReady && info.npCur && confirm('Order created. Pay ' + amt + ' ' + info.coin + ' now from your NOWPayments balance?\n\n(Cancel = you pay it yourself from another wallet.)')) return payGiftOrder(id, wallet, amt, info.coin);
        prompt(manual + '\n\nWallet address (copy):', wallet);
        return '';
      });
    });
  }
  function payGiftOrder(id, wallet, amt, coin) {
    var cur = String(coin || '').toLowerCase();
    if (!/^(ltc|btc|doge|sol)$/.test(cur)) { prompt('Pay ' + amt + ' ' + coin + ' to this address from your wallet within 30 minutes:', wallet); return Promise.resolve('Waiting for your payment.'); }
    return api('adminPayoutAuth', { force: true }).then(function (prep) {
      return np(prep, 'POST', '/payout', { withdrawals: [{ address: wallet, currency: cur, amount: Number(amt) }] }).then(function (res) {
        var pid = String(res.id || (res.withdrawals && res.withdrawals[0] && res.withdrawals[0].batch_withdrawal_id) || '');
        return api('adminGiftOrderRecord', { id: id, payoutId: pid, wantCode: true }).then(function (rec) {
          var head = 'Paid ' + amt + ' ' + coin.toUpperCase() + ' from NOWPayments (payout ' + pid + ').';
          if (!rec.code) return head + '\nApprove it with 2FA in your NOWPayments dashboard now — the order expires 30 minutes after it was created.';
          return np(prep, 'POST', '/payout/' + pid + '/verify', { verification_code: rec.code }).then(function () { return head + '\nVerified. The card arrives once the payment confirms — press "Sync crypto payouts" in a few minutes.'; },
            function (e) { return head + '\n2FA verify failed: ' + e.message + '\nApprove it in your NOWPayments dashboard right away.'; });
        });
      });
    });
  }
  function syncGiftsFromBrowser() {
    return api('adminGiftPending').then(function (g) {
      var n = 0;
      return g.list.reduce(function (pr, w) {
        return pr.then(function () {
          return cr(g, '', 'GET', '/v5/orders/' + encodeURIComponent(w.orderId) + '?ot=' + encodeURIComponent(w.ot)).then(function (o) {
            var slim = { status: o.status || o.state || o.order_state || '', deliveries: (o.deliveries || []).map(function (d) { var x = d.deliverable || {}; return { delivery_state: d.delivery_state, deliverable: { pin_code: x.pin_code, pin_serial: x.pin_serial, security_code: x.security_code, operator_reference: x.operator_reference, redeem_instructions: x.redeem_instructions } }; }) };
            return api('adminGiftOrderRecord', { id: w.id, order: slim }).then(function () { n++; });
          }, function () {});
        });
      }, Promise.resolve()).then(function () { return n; });
    }).catch(function () { return 0; });
  }
  function syncFromBrowser() {
    if (!CB.isLive) return api('adminSyncPayouts').then(function (r) { return r.updated; });
    return syncGiftsFromBrowser().then(function (gn) { return api('adminPayoutAuth').then(function (a) {
      var n = 0;
      return a.list.reduce(function (pr, w) {
        return pr.then(function () {
          return np(a, 'GET', '/payout/' + encodeURIComponent(w.payoutId)).then(function (r) {
            var items = r.withdrawals || (Array.isArray(r) ? r : [r]), it = items[0] || {};
            return api('adminRecordPayout', { id: w.id, status: it.status || r.status || '', hash: it.hash || r.hash || '' }).then(function () { n++; });
          });
        });
      }, Promise.resolve()).then(function () { return n + gn; });
    }, function () { return gn; }); });
  }

  // ---------- withdrawals ----------
  /* Works even before the new Code.gs is deployed (older backends don't send cryptoCur). */
  function guessCur(w) { var m = /\b(ltc|btc|doge|sol|eth|trx|bch|xrp|ton|usdc)\b/i.exec(w.reward + ' ' + w.rewardName); if (!m) return ''; if (w.canSend == null) w.canSend = true; return m[1].toLowerCase(); }
  P.withdrawals = function (st) {
    st = st === undefined ? 'Pending' : st === 'All' ? '' : st;
    api('adminWithdrawals', { status: st }).then(function (l) {
      pane.innerHTML = box('<span>Withdrawals <button class="btn btn-k btn-xs" type="button" id="wsync">Sync crypto payouts</button></span><span class="tabs" style="margin:0">' + ['Pending', 'Processing', 'Paid', 'Denied', 'All'].map(function (s) { return '<button type="button" data-s="' + s + '"' + ((s === 'All' ? '' : s) === st ? ' class="on"' : '') + '>' + s + '</button>'; }).join('') + '</span>',
        T(['Requested', 'Member', 'Reward', 'Coins', 'Value', 'Send to', 'Member info', 'Status', ''], l.map(function (w) {
          return '<tr><td>' + U.dt(w.requested) + '</td><td>' + ulink(w.username, w.userId) + '</td><td>' + esc(w.rewardName) + '</td><td>' + U.c(w.coins) + '</td><td><b>$' + w.usd.toFixed(2) + '</b></td>' +
            '<td><span class="mono">' + esc(w.address || '—') + '</span><div>' + (w.txHash || w.status === 'Processing' ? U.payRef(w) : (w.note ? '<span class="muted">' + esc(w.note) + '</span>' : '')) + '</div>' + (w.payoutId ? '<div class="muted">Payout ID ' + esc(w.payoutId) + '</div>' : '') + (w.giftOrder ? '<div class="muted">Cryptorefills order ' + esc(w.giftOrder.id) + ' · ' + esc(w.giftOrder.state || '') + '<br>pay <b class="mono">' + esc(w.giftOrder.amount) + ' ' + esc(w.giftOrder.coin) + '</b> to <span class="mono">' + esc(w.giftOrder.wallet) + '</span></div>' : '') + '</td><td>' + U.bd(w.userStatus) + ' <span class="muted">life ' + U.c(w.userLifetime) + '</span></td><td>' + U.bd(w.status) + '</td>' +
            '<td style="white-space:nowrap">' + (w.status === 'Pending' && w.crBrand ? '<button class="btn btn-g btn-xs" data-cr="' + w.id + '" title="Buy a real ' + esc(w.crBrand) + ' card on Cryptorefills, emailed to the member">Buy card</button> <button class="btn btn-w btn-xs" data-pay="' + w.id + '" title="Use a code from your stock or mark as sent">Mark paid</button> <button class="btn btn-r btn-xs" data-deny="' + w.id + '">Deny</button>' : w.status === 'Processing' && w.giftOrder ? '<button class="btn btn-o btn-xs" data-crpay="' + w.id + '" data-wallet="' + esc(w.giftOrder.wallet) + '" data-amt="' + esc(w.giftOrder.amount) + '" data-coin="' + esc(w.giftOrder.coin) + '">Pay order</button> <button class="btn btn-w btn-xs" data-pay="' + w.id + '">Mark paid</button>' : (w.status === 'Pending' && (w.cryptoCur = w.cryptoCur || guessCur(w)) ? '<button class="btn btn-g btn-xs" data-np="' + w.id + '" data-usd="' + w.usd + '" data-cur="' + esc(w.cryptoCur) + '" data-addr="' + esc(w.address) + '" data-can="' + (w.canSend ? 1 : 0) + '">Pay ' + esc(w.cryptoCur.toUpperCase()) + '</button> <button class="btn btn-w btn-xs" data-pay="' + w.id + '" title="Mark as paid (you sent it yourself)">Mark paid</button> <button class="btn btn-r btn-xs" data-deny="' + w.id + '">Deny</button>' : w.status === 'Pending' || w.status === 'Processing' ? '<button class="btn btn-g btn-xs" data-pay="' + w.id + '">' + (w.status === 'Processing' ? 'Mark paid' : 'Pay') + '</button> <button class="btn btn-r btn-xs" data-deny="' + w.id + '">Deny</button>' : '<button class="btn btn-w btn-xs" data-reopen="' + w.id + '">Reopen</button>')) + '</td></tr>';
        }), 'Nothing here.')) +
        '<p class="muted">Coins shown = total charged (value + fee). <b>Pay LTC / BTC / ...</b> = sends the coins from your NOWPayments balance straight to the member&#39;s wallet; the transaction hash then shows automatically. <b>Mark paid</b> = you sent it yourself (PayPal, or crypto by hand). <b>Buy card</b> = buys a real gift card on Cryptorefills (emailed to the member, code shown in their history); you pay the order in crypto, from NOWPayments in one click or from any wallet. For gift cards, a matching code from Rewards &amp; Stock is attached automatically. Deny = coins go back to the member. The member gets an email either way.</p>';
      $$('[data-s]').forEach(function (b) { b.onclick = function () { location.hash = 'withdrawals/' + b.getAttribute('data-s'); }; });
      $('#wsync').onclick = function () { var b = this; U.busy(b, true); syncFromBrowser().then(function (n) { alert(n + ' payout(s) updated.'); P.withdrawals(st || 'All'); }).catch(function (e) { U.busy(b, false); alert(e.message); }); };
      bindUsers();
      function set(id, status, ask) {
        var note = ask ? prompt(ask, '') : '';
        if (note === null) return;
        api('adminSetWithdrawal', { id: id, status: status, note: note }).then(function () { menu(); P.withdrawals(st || 'All'); }).catch(U.err);
      }
      $$('[data-pay]').forEach(function (b) { b.onclick = function () { set(b.getAttribute('data-pay'), 'Paid', 'Optional note for the member (TX hash / gift card code). Leave blank to auto-attach a stock code:'); }; });
      $$('[data-deny]').forEach(function (b) { b.onclick = function () { set(b.getAttribute('data-deny'), 'Denied', 'Reason (shown to member):'); }; });
      $$('[data-cr]').forEach(function (b) { b.onclick = function () { U.busy(b, true); buyCard(b.getAttribute('data-cr')).then(function (msg) { if (msg) alert(msg); menu(); P.withdrawals('Processing'); }).catch(function (e) { U.busy(b, false); alert(e.message); }); }; });
      $$('[data-crpay]').forEach(function (b) { b.onclick = function () { U.busy(b, true); payGiftOrder(b.getAttribute('data-crpay'), b.getAttribute('data-wallet'), b.getAttribute('data-amt'), b.getAttribute('data-coin')).then(function (msg) { alert(msg); P.withdrawals('Processing'); }).catch(function (e) { U.busy(b, false); alert(e.message); }); }; });
      $$('[data-np]').forEach(function (b) { b.onclick = function () {
        var cur = b.getAttribute('data-cur').toUpperCase(), id = b.getAttribute('data-np');
        if (b.getAttribute('data-can') !== '1') { alert('NOWPayments is not set up yet. Go to Crypto Payouts, save your API key, email, password (and 2FA secret), then try again. Or use "Mark paid" if you sent it yourself.'); return; }
        if (!confirm('Send $' + Number(b.getAttribute('data-usd')).toFixed(2) + ' in ' + cur + ' from your NOWPayments balance to:\n\n' + b.getAttribute('data-addr') + '\n\nCrypto payouts cannot be reversed. Send now?')) return;
        U.busy(b, true);
        sendFromBrowser(id).then(function (msg) { alert(msg); menu(); P.withdrawals('Processing'); }).catch(function (e) {
          U.busy(b, false);
          if (/unknown action/i.test(e.message)) alert('Your Google Apps Script is still running the OLD Code.gs.\n\nPaste the new apps-script/Code.gs from GitHub into Apps Script, then Deploy > Manage deployments > Edit > New version > Deploy.');
          else alert(e.message);
        });
      }; });
      $$('[data-reopen]').forEach(function (b) { b.onclick = function () { if (confirm('Move back to Pending?')) set(b.getAttribute('data-reopen'), 'Pending'); }; });
    }).catch(fail);
  };

  // ---------- offerwalls ----------
  function pbBase(r) { return r.postbackBaseUrl || (window.CB_CONFIG && CB_CONFIG.API_URL) || '[YOUR APPS SCRIPT URL or RELAY URL]'; }
  function pbUrl(base, w) { return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'action=postback&wall=' + encodeURIComponent(w.id || 'WALL_ID') + '&key=' + (w.postbackKey || 'KEY_MADE_ON_SAVE') + (w.postbackParams ? '&' + w.postbackParams : ''); }
  P.walls = function (openId) {
    api('adminWalls').then(function (r) {
      var base = pbBase(r);
      pane.innerHTML = box('<span>Offerwalls</span><span class="inl"><select id="wp">' + opts(Object.keys(CB_WALL_PRESETS).map(function (k) { return [k, k === 'custom' ? 'Custom / other' : CB_WALL_PRESETS[k].name]; })) + '</select><button class="btn btn-g btn-xs" id="wadd" type="button">+ Add</button></span>',
        T(['Wall', 'Category', 'Status', 'Postbacks', 'Errors', 'Coins credited', ''], r.walls.map(function (w) {
          return '<tr><td><b style="color:' + esc(w.color) + '">' + esc(w.name) + '</b> <span class="muted">' + esc(w.id) + (w.wallUrl ? '' : ' · no link') + '</span></td><td>' + esc(w.category) + '</td><td>' + U.bd(w.active === 'true' ? 'on' : 'off') + '</td>' +
            '<td>' + w.postbacks + '</td><td>' + (w.errors ? '<span class="neg">' + w.errors + '</span>' : 0) + '</td><td>' + U.c(w.earned) + '</td><td style="white-space:nowrap"><button class="btn btn-b btn-xs" data-we="' + esc(w.id) + '">Edit</button> <a class="btn btn-w btn-xs" href="#postbacks/' + esc(w.id) + '">Log</a> <button class="btn btn-r btn-xs" data-wd="' + esc(w.id) + '">&times;</button></td></tr>';
        }), 'No offerwalls.')) + '<div id="wed"></div>' +
        (CB.isLive ? '' : '<p class="msg info">Demo mode: real networks can\'t reach this browser. Use the Demo Wall or "Send test" to try the flow.</p>');
      $('#wadd').onclick = function () { var k = $('#wp').value, pr = {}; Object.keys(CB_WALL_PRESETS[k]).forEach(function (f) { pr[f] = CB_WALL_PRESETS[k][f]; }); pr.id = k === 'custom' ? '' : k; pr.active = 'false'; editor(pr, true); };
      $$('[data-we]').forEach(function (b) { b.onclick = function () { editor(r.walls.filter(function (w) { return w.id === b.getAttribute('data-we'); })[0], false); }; });
      $$('[data-wd]').forEach(function (b) { b.onclick = function () { if (confirm('Delete this offerwall? Its postbacks will stop working.')) api('adminDeleteWall', { id: b.getAttribute('data-wd') }).then(function () { P.walls(); }).catch(U.err); }; });
      if (openId) { var ow = r.walls.filter(function (w) { return w.id === openId; })[0]; if (ow) editor(ow, false); }

      function editor(w, isNew) {
        var preset = CB_WALL_PRESETS[w.id] || (isNew ? CB_WALL_PRESETS[$('#wp').value] : null);
        function inp(n, l, extra) { return '<label>' + l + '<input type="text" name="' + n + '" value="' + esc(w[n] || '') + '"' + (extra || '') + '></label>'; }
        $('#wed').innerHTML = box('<span>' + (isNew ? 'Add' : 'Edit') + ' offerwall: ' + esc(w.name || 'new') + '</span><a href="#" id="wx">Close &times;</a>', '<form class="f bb" id="wf">' +
          (preset && preset.help ? '<p class="msg info">' + esc(preset.help) + '</p>' : '') +
          '<div class="g3">' + inp('id', 'Wall ID (lowercase)', isNew ? '' : ' readonly') + inp('name', 'Display name') + '<label>Category<select name="category">' + opts(WCATS, w.category) + '</select></label></div>' +
          '<div class="g3">' + inp('description', 'Short description') + inp('badge', 'Ribbon (HOT, +20%…)') + '<div class="g2">' + inp('color', 'Color') + inp('sort', 'Order') + '</div></div>' +
          inp('logo', 'Logo image URL (optional — only use logos you have the right to use; blank = name in big letters)') +
          inp('wallUrl', 'Offerwall link — put {user_id} where the member ID goes', ' placeholder="https://network.com/wall?app=123&uid={user_id}"') +
          '<div class="inl"><label class="ck"><input type="checkbox" name="active"' + (w.active === 'true' ? ' checked' : '') + '> Active</label><label class="ck"><input type="checkbox" name="embed"' + (w.embed !== 'false' ? ' checked' : '') + '> Show inside site (iframe)</label>' + (isNew ? '' : '<label class="ck"><input type="checkbox" name="newKey"> Make new postback key</label>') + '</div>' +
          '<div class="cat">Postback</div>' + inp('postbackParams', 'Postback parameters (our_name={THEIR_MACRO}&…)') +
          '<div class="g3">' + inp('paramUser', 'User param') + inp('paramTx', 'Transaction ID param') + inp('paramAmount', 'Coins param') + inp('amountMultiplier', 'Coins multiplier') + inp('paramPayout', 'Revenue ($) param') + inp('paramOffer', 'Offer name param') +
          inp('paramStatus', 'Status param') + inp('reversalValues', 'Chargeback values (comma)') + inp('pendingValues', 'Pending values (comma)') + '</div>' +
          '<div class="g3"><label>Hash<select name="hashAlgo">' + opts(r.algos, w.hashAlgo || 'none') + '</select></label>' + inp('hashParam', 'Hash param') + inp('hashTemplate', 'Hash formula e.g. {user}{rev}{secret}') + inp('secret', 'Secret key') + inp('successResponse', 'Reply on success') + '</div>' +
          '<label>Postback URL — paste into the network:<code id="wurl" style="display:block;padding:6px;border:1px solid #ccc"></code></label>' +
          '<p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Save Offerwall</button></div></form>' +
          (isNew ? '' : '<div class="bb" style="border-top:1px solid #ddd"><b>Send test postback</b> <span class="muted">(wall must be Active)</span><div class="inl" style="margin-top:4px"><input type="text" id="tu" placeholder="username" value="' + esc(U.me.username) + '"><input type="number" id="ta" value="100" style="width:90px"> coins ' +
            '<button class="btn btn-b btn-xs" type="button" id="tc">Test credit</button><button class="btn btn-r btn-xs" type="button" id="tr">Test chargeback</button></div><pre id="tout" class="mono" style="white-space:pre-wrap;margin:6px 0 0"></pre></div>'), 'o');
        var f = $('#wf');
        function url() { var d = U.fd(f); $('#wurl').textContent = pbUrl(base, { id: d.id, postbackKey: w.postbackKey, postbackParams: d.postbackParams }); }
        f.oninput = url; url();
        $('#wx').onclick = function (e) { e.preventDefault(); $('#wed').innerHTML = ''; };
        f.onsubmit = function (e) {
          e.preventDefault(); var d = U.fd(f), b = $('button', f); U.busy(b, true);
          api('adminSaveWall', { wall: d, isNew: isNew, newKey: !!d.newKey }).then(function () { P.walls(d.id.toLowerCase()); }).catch(function (x) { U.busy(b, false); U.say($('.msg', f), x.message); });
        };
        var lastTx = '';
        function test(rev) {
          api('adminTestPostback', { id: w.id, username: $('#tu').value, amount: $('#ta').value, reverse: rev, txid: rev ? lastTx : '' })
            .then(function (x) { if (!rev) lastTx = x.txid; $('#tout').textContent = 'Sent: ' + x.sent + '\nReply: ' + x.response; })
            .catch(function (x) { $('#tout').textContent = 'Error: ' + x.message; });
        }
        if (!isNew) { $('#tc').onclick = function () { test(false); }; $('#tr').onclick = function () { test(true); }; }
        $('#wed').scrollIntoView();
      }
    }).catch(fail);
  };
  P.postbacks = function (wall) {
    Promise.all([api('adminWalls'), api('adminPostbacks', { wall: wall || '' })]).then(function (res) {
      pane.innerHTML = box('<span>Postback Log</span><select id="pbw"><option value="">All walls</option>' + opts(res[0].walls.map(function (w) { return [w.id, w.name]; }), wall) + '</select>',
        T(['Date', 'Wall', 'Member', 'TX ID', 'Coins', 'Rev $', 'Type', 'Result', 'Params'], res[1].map(function (p) {
          return '<tr><td style="white-space:nowrap">' + U.dt(p.date) + '</td><td>' + esc(p.wall) + '</td><td>' + esc(p.username || '—') + '</td><td class="mono">' + esc(p.txid) + '</td><td>' + esc(p.amount) + '</td><td>' + esc(p.revenue) + '</td><td>' + esc(p.status) + '</td>' +
            '<td class="' + (p.result.indexOf('ERROR') >= 0 ? 'neg' : 'pos') + '">' + esc(p.result) + '</td><td><details><summary class="muted">show</summary><span class="mono">' + esc(p.params) + '</span></details></td></tr>';
        }), 'No postbacks yet.'));
      $('#pbw').onchange = function () { location.hash = 'postbacks/' + this.value; };
    }).catch(fail);
  };

  // ---------- promo codes ----------
  P.promos = function () {
    api('adminPromos').then(function (l) {
      pane.innerHTML = box('<span>Add / edit promo code</span>', '<form class="f bb" id="pf"><div class="g3"><label>Code<input type="text" name="id" required style="text-transform:uppercase"></label><label>Coins<input type="number" name="coins" required step="any"></label><label>Max uses (0 = unlimited)<input type="number" name="maxUses" value="100"></label>' +
        '<label>Expires (blank = never)<input type="date" name="expires"></label><label>Note<input type="text" name="note"></label><label class="ck" style="align-self:end"><input type="checkbox" name="active" checked> Active</label></div><p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Save Code</button></div></form>', 'g') +
        box('<span>Promo codes</span>', T(['Code', 'Coins', 'Used', 'Expires', 'Status', 'Note', ''], l.map(function (c, i) {
          return '<tr><td><b class="mono">' + esc(c.id) + '</b></td><td>' + U.c(c.coins) + '</td><td>' + c.uses + ' / ' + (c.maxUses || '∞') + '</td><td>' + esc(c.expires || 'never') + '</td><td>' + U.bd(c.active ? 'on' : 'off') + '</td><td>' + esc(c.note) + '</td>' +
            '<td><button class="btn btn-b btn-xs" data-pe="' + i + '">Edit</button> <button class="btn btn-r btn-xs" data-pd="' + esc(c.id) + '">&times;</button></td></tr>';
        })));
      var f = $('#pf');
      f.onsubmit = function (e) { e.preventDefault(); var d = U.fd(f); api('adminSavePromo', { promo: d }).then(function () { P.promos(); }).catch(function (x) { U.say($('.msg', f), x.message); }); };
      $$('[data-pe]').forEach(function (b) { b.onclick = function () { var c = l[b.getAttribute('data-pe')]; f.id.value = c.id; f.coins.value = c.coins; f.maxUses.value = c.maxUses; f.expires.value = c.expires; f.note.value = c.note; f.active.checked = c.active; f.scrollIntoView(); }; });
      $$('[data-pd]').forEach(function (b) { b.onclick = function () { if (confirm('Delete code ' + b.getAttribute('data-pd') + '?')) api('adminDeletePromo', { id: b.getAttribute('data-pd') }).then(function () { P.promos(); }).catch(U.err); }; });
    }).catch(fail);
  };

  // ---------- rewards & gift card stock ----------
  P.rewards = function () {
    api('adminRewards').then(function (r) {
      var stock = {};
      r.cards.forEach(function (c) { if (c.status === 'Available') { var k = c.reward + ':' + c.coins; stock[k] = (stock[k] || 0) + 1; } });
      var names = {}; r.rewards.forEach(function (x) { names[x.id] = x.name; });
      pane.innerHTML = box('<span>Rewards (withdrawal methods)</span><button class="btn btn-g btn-xs" id="radd" type="button">+ Add reward</button>', T(['ID', 'Name', 'Type', 'Min coins', 'Fee', 'Fixed amounts', 'Asks for', 'Status', ''], r.rewards.map(function (x, i) {
          return '<tr><td class="mono">' + esc(x.id) + '</td><td><b style="color:' + esc(x.color) + '">' + esc(x.name) + '</b></td><td>' + esc(x.category) + '</td><td>' + U.c(x.minCoins) + '</td><td>' + U.c(x.feeCoins) + '</td><td>' + (x.denoms.map(U.c).join(', ') || '—') + '</td><td>' + esc(x.field || '—') + '</td><td>' + U.bd(x.active ? 'on' : 'off') + '</td>' +
            '<td><button class="btn btn-b btn-xs" data-re="' + i + '">Edit</button> <button class="btn btn-r btn-xs" data-rd="' + esc(x.id) + '">&times;</button></td></tr>';
        })) + '<div id="red"></div>') +
        box('<span>Gift card stock — add codes</span>', '<form class="f bb" id="cf"><div class="g3"><label>Reward<select name="reward">' + opts(r.rewards.filter(function (x) { return x.category === 'giftcard'; }).map(function (x) { return [x.id, x.name]; })) + '</select></label>' +
          '<label>Card value in coins<input type="number" name="coins" placeholder="e.g. 5000" required></label><div class="muted" style="align-self:end">Codes matching a request\'s reward + coins are delivered automatically.</div></div>' +
          '<label>Codes (one per line)<textarea name="codes" rows="3"></textarea></label><p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Add Codes</button></div></form>' +
          '<div class="bb" style="padding-top:0">In stock: ' + (Object.keys(stock).map(function (k) { var p = k.split(':'); return '<span class="rw">' + esc(names[p[0]] || p[0]) + ' ' + U.c(p[1]) + ' × <b>' + stock[k] + '</b></span>'; }).join('') || '<span class="muted">nothing</span>') + '</div>' +
          T(['Added', 'Reward', 'Coins', 'Code', 'Status', 'Given to', ''], r.cards.slice(0, 100).map(function (c) { return '<tr><td>' + U.date(c.date) + '</td><td>' + esc(names[c.reward] || c.reward) + '</td><td>' + U.c(c.coins) + '</td><td class="mono">' + esc(c.code) + '</td><td>' + U.bd(c.status) + '</td><td>' + esc(c.assignedTo || '—') + '</td><td><button class="btn btn-r btn-xs" data-cd="' + esc(c.id) + '">&times;</button></td></tr>'; }), 'No codes in stock.'), 'o');
      function edit(x, isNew) {
        x = x || { id: '', name: '', category: 'crypto', minCoins: 500, feeCoins: 0, denoms: [], field: '', color: '#555555', active: true, sort: r.rewards.length + 1, logo: '' };
        $('#red').innerHTML = '<form class="f bb" id="rf" style="background:#fffbe0;border-top:1px solid #d9c56a"><div class="g3"><label>ID<input type="text" name="id" value="' + esc(x.id) + '"' + (isNew ? '' : ' readonly') + '></label><label>Name<input type="text" name="name" value="' + esc(x.name) + '"></label><label>Type<select name="category">' + opts([['crypto', 'Crypto'], ['cash', 'Cash'], ['giftcard', 'Gift card']], x.category) + '</select></label>' +
          '<label>Min coins<input type="number" name="minCoins" value="' + x.minCoins + '"></label><label>Fee (coins, added on top)<input type="number" name="feeCoins" value="' + x.feeCoins + '"></label><label>Fixed amounts (blank = any)<input type="text" name="denoms" value="' + x.denoms.join(',') + '" placeholder="5000,10000"></label>' +
          '<label>Ask member for (blank = nothing)<input type="text" name="field" value="' + esc(x.field) + '" placeholder="LTC wallet address"></label><label>Color<input type="text" name="color" value="' + esc(x.color) + '"></label><label>Order<input type="number" name="sort" value="' + x.sort + '"></label></div>' +
          '<div class="g2"><label>Logo image URL (optional)<input type="text" name="logo" value="' + esc(x.logo || '') + '"></label>' +
          '<label>Instant payout coin (NOWPayments code, e.g. ltc, doge, sol, btc, usdttrc20 — blank = manual)<input type="text" name="payCurrency" value="' + esc(x.payCurrency || '') + '"></label></div>' +
          '<div class="g2"><label>Cryptorefills product name (gift cards; exact, e.g. Amazon.com, Steam, Roblox, Google Play, Xbox)<input type="text" name="crBrand" value="' + esc(x.crBrand || '') + '"></label><label>Cryptorefills country (US, GB, CA...)<input type="text" name="crCountry" value="' + esc(x.crCountry || '') + '" maxlength="2"></label></div>' +
          '<label class="ck"><input type="checkbox" name="active"' + (x.active ? ' checked' : '') + '> Active</label><p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Save Reward</button></div></form>';
        $('#rf').onsubmit = function (e) { e.preventDefault(); var f = this; api('adminSaveReward', { reward: U.fd(f) }).then(function () { P.rewards(); }).catch(function (x2) { U.say($('.msg', f), x2.message); }); };
      }
      $('#radd').onclick = function () { edit(null, true); };
      $$('[data-re]').forEach(function (b) { b.onclick = function () { edit(r.rewards[b.getAttribute('data-re')], false); }; });
      $$('[data-rd]').forEach(function (b) { b.onclick = function () { if (confirm('Delete reward ' + b.getAttribute('data-rd') + '? (Turning it off is usually better.)')) api('adminDeleteReward', { id: b.getAttribute('data-rd') }).then(function () { P.rewards(); }).catch(U.err); }; });
      $$('[data-cd]').forEach(function (b) { b.onclick = function () { if (confirm('Delete this code?')) api('adminDeleteCard', { id: b.getAttribute('data-cd') }).then(function () { P.rewards(); }).catch(U.err); }; });
      $('#cf').onsubmit = function (e) { e.preventDefault(); var f = this; api('adminAddCards', U.fd(f)).then(function () { P.rewards(); }).catch(function (x) { U.say($('.msg', f), x.message); }); };
    }).catch(fail);
  };

  // ---------- leaderboard ----------
  P.leaderboard = function () {
    api('adminLeaderboard').then(function (lb) {
      pane.innerHTML = '<p class="msg info">Prizes are set in <a href="#settings">Settings</a> (lbDaily / lbWeekly / lbMonthly). When a period ends, check the winners and press Pay — each period can only be paid once.</p><div class="row">' +
        ['daily', 'weekly', 'monthly'].map(function (k) {
          var d = lb[k], prev = d.previous;
          function rows(s) { return T(['#', 'Member', 'Coins', 'Prize'], s.rows.map(function (r) { return '<tr><td>' + r.rank + '</td><td>' + ulink(r.username, r.userId) + '</td><td>' + U.c(r.coins) + '</td><td>' + (r.prize ? U.c(r.prize) : '—') + '</td></tr>'; })); }
          return box('<span>' + k.toUpperCase() + '</span><span class="muted" style="color:#ccc">' + (d.prizes.length ? d.prizes.map(U.c).join(' / ') : 'no prizes') + '</span>',
            '<div class="bb"><b>Current</b> <span class="muted">(ends ' + U.dt(d.current.end) + ')</span></div>' + rows(d.current) +
            '<div class="bb"><b>Previous</b> <span class="muted">' + U.date(prev.start) + '</span> ' + (d.previousPaid ? U.bd('Paid') : (d.prizes.length && prev.rows.length ? '<button class="btn btn-o btn-xs" data-pay="' + k + '">Pay prizes</button>' : '')) + '</div>' + rows(prev));
        }).join('') + '</div>';
      bindUsers();
      $$('[data-pay]').forEach(function (b) { b.onclick = function () { if (confirm('Credit prizes to last period\'s ' + b.getAttribute('data-pay') + ' winners?')) api('adminPayLeaderboard', { period: b.getAttribute('data-pay') }).then(function () { P.leaderboard(); }).catch(U.err); }; });
    }).catch(fail);
  };

  // ---------- chat ----------
  P.chat = function () {
    api('chatList').then(function (l) {
      pane.innerHTML = box('<span>Live chat (latest 40)</span>', T(['When', 'Member', 'Message', ''], l.slice().reverse().map(function (m) {
        return '<tr><td>' + U.dt(m.date) + '</td><td>' + esc(m.username) + ' ' + U.lvl(m.level, m.admin) + '</td><td>' + esc(m.message) + '</td><td><button class="btn btn-r btn-xs" data-cd="' + esc(m.id) + '">Delete</button></td></tr>';
      }), 'No messages.') + '<form class="chatf" id="acf"><input type="text" maxlength="200" placeholder="Post as admin..."><button class="btn btn-k btn-xs" type="submit">Send</button></form>') +
        '<p class="muted">To mute or ban someone, open them in <a href="#users">Users</a> and set Status to muted / banned. Settings → chatMinEarned blocks brand-new accounts from chatting.</p>';
      $$('[data-cd]').forEach(function (b) { b.onclick = function () { api('adminDeleteChat', { id: b.getAttribute('data-cd') }).then(function () { P.chat(); }).catch(U.err); }; });
      $('#acf').onsubmit = function (e) { e.preventDefault(); var i = $('input', this); api('chatSend', { message: i.value }).then(function () { P.chat(); }).catch(U.err); };
    }).catch(fail);
  };

  // ---------- tickets ----------
  P.tickets = function () {
    api('adminTickets').then(function (l) {
      pane.innerHTML = box('<span>Support tickets</span>', T(['Date', 'From', 'Subject', 'Message', 'Status', ''], l.map(function (k) {
        return '<tr><td>' + U.dt(k.date) + '</td><td>' + esc(k.name) + '<div class="muted">' + esc(k.email) + '</div></td><td>' + esc(k.subject) + '</td><td style="max-width:340px">' + esc(k.message) + '</td><td>' + U.bd(k.status) + '</td>' +
          '<td style="white-space:nowrap"><a class="btn btn-b btn-xs" href="mailto:' + esc(k.email) + '?subject=' + encodeURIComponent('Re: ' + k.subject) + '">Reply</a> <button class="btn btn-w btn-xs" data-tk="' + esc(k.id) + '" data-st="' + (k.status === 'Open' ? 'Closed' : 'Open') + '">' + (k.status === 'Open' ? 'Close' : 'Reopen') + '</button></td></tr>';
      }), 'No tickets.'));
      $$('[data-tk]').forEach(function (b) { b.onclick = function () { api('adminSetTicket', { id: b.getAttribute('data-tk'), status: b.getAttribute('data-st') }).then(function () { menu(); P.tickets(); }).catch(U.err); }; });
    }).catch(fail);
  };

  // ---------- crypto payouts (NOWPayments) ----------
  P.payouts = function (check) {
    api('adminPayoutStatus', { check: check === 'check' }).then(function (o) {
      function key(k, label, type) { return '<label>' + label + ' ' + (o.keys[k] ? '<span class="bd b-on">saved</span>' : '<span class="bd b-off">not set</span>') +
        '<input type="' + (type || 'password') + '" name="' + k + '" autocomplete="off" placeholder="' + (o.keys[k] ? 'leave blank to keep' : 'paste here') + '"></label>'; }
      var bal = o.balance ? Object.keys(o.balance).map(function (c) { var v = o.balance[c]; return '<span class="rw2">' + esc(c.toUpperCase()) + ': <b>' + esc(v && v.amount != null ? v.amount : v) + '</b></span>'; }).join('') || '<span class="muted">Empty balance.</span>' : '';
      var ready = o.keys.apiKey && o.keys.email && o.keys.password;
      pane.innerHTML = box('<span>Crypto payouts</span><span>Admin "Pay" button: ' + U.bd(ready ? 'on' : 'off', ready ? 'READY' : 'KEYS MISSING') + ' &nbsp; Automatic member payouts: ' + U.bd(o.on ? 'on' : 'off', o.on ? 'ON' : 'OFF') + '</span>',
        '<div class="bb"><div class="stat"><div class="' + (o.on ? '' : 'warn') + '"><b>' + esc(o.provider) + '</b><span>Automatic payouts for level 5+ members (Settings → payoutProvider). Not needed for the admin Pay button.</span></div>' +
          '<div><b>Lv ' + esc((U.meData.instant || {}).level || '') + '+</b><span>Required level (instantCryptoLevel)</span></div><div><b>' + (o.sandbox ? 'Sandbox' : 'Live') + '</b><span>Server (nowSandbox)</span></div></div>' +
          (o.steps ? '<table class="t" style="margin-top:10px"><tbody>' + o.steps.map(function (x) { return '<tr><td>' + (x.ok ? '<b class="g">&#10003;</b>' : '<b class="r">&#10007;</b>') + '</td><td>' + esc(x.name) + '</td><td class="' + (x.ok ? 'muted' : 'r') + '">' + esc(x.info) + '</td></tr>'; }).join('') + '</tbody></table>' : (o.error ? '<p class="msg err" style="margin-top:10px">' + esc(o.error) + '</p>' : '')) + (bal ? '<div style="margin-top:10px"><b>NOWPayments balance:</b><br>' + bal + '</div>' : '') +
          '<p class="msg info" id="myip" style="margin-top:10px">Checking this device\'s IP...</p><div class="inl" style="margin-top:10px"><a class="btn btn-b" href="#payouts/check">Test connection &amp; show balance</a><button class="btn btn-k" type="button" id="psync">Sync payouts now</button><a class="btn btn-w" href="#settings">Payout settings</a></div></div>', 'g') +
        box('<span>NOWPayments keys</span><span class="muted">stored in Script Properties — never shown again</span>',
          (o.canHttp ? '' : '<p class="msg info" style="margin:12px 12px 0">Demo mode: keys can only be saved on the live Google Sheets backend. Set payoutProvider = demo to try instant payouts with fake hashes.</p>') +
          '<form class="f bb" id="kf"><div class="g2">' + key('apiKey', 'API key') + key('twofa', '2FA secret (base32, from the authenticator setup)') + key('email', 'Account email', 'email') + key('password', 'Account password') + '</div>' +
          '<p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Save keys</button></div></form>') +
        box('<span>Setup checklist</span>', '<div class="bb"><ol style="margin:0;padding-left:20px;line-height:1.8">' +
          '<li>Create a NOWPayments account, verify it and <b>top up</b> your balance with the coins you want to pay out.</li>' +
          '<li>Dashboard → Settings → Payments: create an <b>API key</b>. Turn on <b>2FA with an authenticator app</b> and copy the secret (the text code shown next to the QR).</li>' +
          '<li><b>Whitelist the IP of the device you run the admin panel on</b> (shown above) in NOWPayments → Settings → Whitelist IPs. Admin &quot;Pay&quot; sends from your browser, so Google&#39;s changing IPs don&#39;t matter. Automatic instant payouts for members still come from Google, so they only work if NOWPayments turns off IP whitelisting.</li>' +
          '<li>Paste the API key, email, password and 2FA secret above, then press <b>Test connection</b>.</li>' +
          '<li>Settings: set <b>payoutProvider = nowpayments</b> and adjust instantCryptoLevel, instantCryptoMaxUsd, instantCryptoDailyUsd, instantCryptoDailyTotalUsd and instantMinAgeDays.</li>' +
          '<li>In the Google Sheet menu: <b>CashBlitz → Turn on payout auto-sync</b> so transaction hashes are fetched every 5 minutes.</li>' +
          '<li>Rewards &amp; Stock: crypto rewards (ltc, sol, doge, btc) pay out automatically; set "Instant payout coin" for others (e.g. usdttrc20).</li></ol>' +
          '<p class="muted" style="margin-top:8px">Members below the level, new accounts, flagged users and amounts over the limits still go to manual review in Withdrawals. Test with small amounts first, or set nowSandbox = true.</p></div>');
      myIp().then(function (ip) { var el = $('#myip'); if (el && ip) el.innerHTML = 'This device\'s IP: <b class="y">' + esc(ip) + '</b> — add it in NOWPayments → Settings → Whitelist IPs. "Pay" buttons send from this device.'; });
      $('#psync').onclick = function () { var b = this; U.busy(b, true); syncFromBrowser().then(function (n) { return { updated: n }; }).then(function (r) { U.busy(b, false); alert(r.updated + ' payout(s) updated.'); }).catch(function (e) { U.busy(b, false); U.err(e); }); };
      $('#kf').onsubmit = function (e) {
        e.preventDefault(); var f = this, m = $('.msg', f), d = U.fd(f);
        api('adminSavePayoutKeys', d).then(function () { U.say(m, 'Saved.', 'ok'); setTimeout(function () { P.payouts(); }, 600); }).catch(function (x) { U.say(m, x.message); });
      };
    }).catch(fail);
  };

  // ---------- settings & logs ----------
  P.settings = function () {
    api('adminSettings').then(function (l) {
      pane.innerHTML = box('<span>Site settings</span>', '<form class="f bb" id="sf">' + l.map(function (s) {
        return '<label>' + esc(s.key) + ' <span class="muted" style="font-weight:normal">— ' + esc(s.description) + '</span>' + (/^(true|false)$/.test(s.value) ? '<select name="' + esc(s.key) + '">' + opts(['true', 'false'], s.value) + '</select>' : '<input type="text" name="' + esc(s.key) + '" value="' + esc(s.value) + '">') + '</label>';
      }).join('') + '<p class="msg hidden"></p><div><button class="btn btn-g" type="submit">Save Settings</button></div></form>', 'g');
      $('#sf').onsubmit = function (e) { e.preventDefault(); var f = this; api('adminSaveSettings', { settings: U.fd(f) }).then(function () { U.say($('.msg', f), 'Saved.', 'ok'); }).catch(function (x) { U.say($('.msg', f), x.message); }); };
    }).catch(fail);
  };
  P.logs = function () {
    api('adminLogs').then(function (l) {
      pane.innerHTML = box('<span>Admin logs</span>', T(['Date', 'Admin', 'Action', 'Details'], l.map(function (x) { return '<tr><td style="white-space:nowrap">' + U.dt(x.date) + '</td><td>' + esc(x.admin) + '</td><td>' + esc(x.action) + '</td><td>' + esc(x.details) + '</td></tr>'; }), 'No admin actions yet.'));
    }).catch(fail);
  };
})();
