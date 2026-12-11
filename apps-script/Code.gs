/**
 * ============================================================
 *  CashBlitz (compact edition) — Google Apps Script backend (Code.gs)
 * ============================================================
 *  SETUP (about 5 minutes):
 *   1. Create a new Google Sheet. Extensions → Apps Script. Delete the sample code, paste this file, Save.
 *   2. Choose "setupSheets" in the toolbar and click Run. Approve the permissions.
 *      It creates all sheets, default settings, rewards, the WELCOME promo code and an "admin" account.
 *      THE ADMIN PASSWORD IS SHOWN IN A POPUP (and in Executions / Logs). WRITE IT DOWN.
 *   3. Deploy → New deployment → Web app.  Execute as: Me.  Who has access: Anyone.  Copy the /exec URL.
 *   4. Paste that URL into js/config.js → API_URL and upload the site files.
 *  After editing this code: Deploy → Manage deployments → Edit → Version: New version → Deploy.
 *
 *  Sheets: Users, Sessions, Transactions, Withdrawals, Rewards, GiftCards, PromoCodes, Chat, Tickets, PollVotes,
 *          Settings, AdminLogs, Postbacks, Offerwalls.   Never rename the header row.
 *  Instant crypto payouts (NOWPayments): keys live in Script Properties (set them in Admin -> Crypto Payouts).
 *  Turn on the 5-minute hash sync from the sheet menu: CashBlitz -> Turn on payout auto-sync.
 *  All amounts are COINS (Settings → coinsPerDollar, default 1000 = $1).
 * ============================================================
 */

// Leave empty when opened from the spreadsheet (Extensions → Apps Script). Standalone script? Put the Sheet ID here.
var SPREADSHEET_ID = '';

/* ===== CashBlitz core logic (compact edition) =====
 * Shared by the browser demo mode (js/api.js) and Google Apps Script (Code.gs).
 * All money is kept in COINS (default 1,000 coins = $1.00). A "store" keeps tables of rows;
 * an "env" gives time, hashing, randomness and email.
 */
var CB_SCHEMA = {
  Users: ['id', 'username', 'email', 'passHash', 'salt', 'role', 'balance', 'lifetime', 'referrer', 'status', 'joined', 'lastLogin', 'lastFaucet', 'note', 'refCode', 'hideLevel', 'levelOverride'],
  Sessions: ['id', 'userId', 'expires', 'scope'],
  Transactions: ['id', 'userId', 'username', 'type', 'description', 'amount', 'status', 'date', 'ref', 'releaseAt'],
  Withdrawals: ['id', 'userId', 'username', 'reward', 'rewardName', 'coins', 'usd', 'fee', 'address', 'status', 'requested', 'processed', 'note', 'payoutId', 'txHash', 'currency', 'cryptoAmount', 'giftLink', 'gbBrand'],
  Rewards: ['id', 'name', 'category', 'minCoins', 'feeCoins', 'denoms', 'field', 'color', 'active', 'sort', 'logo', 'payCurrency'],
  GiftCards: ['id', 'reward', 'coins', 'code', 'status', 'assignedTo', 'date'],
  PromoCodes: ['id', 'coins', 'maxUses', 'uses', 'expires', 'active', 'note'],
  Chat: ['id', 'username', 'message', 'date'],
  Tickets: ['id', 'name', 'email', 'subject', 'message', 'status', 'date'],
  PollVotes: ['id', 'userId', 'poll', 'choice', 'date'],
  EventSpins: ['id', 'event', 'userId', 'username', 'prize', 'date'],
  EventGrants: ['id', 'event', 'userId', 'username', 'spins', 'admin', 'note', 'date'],
  Settings: ['id', 'value', 'description'],
  AdminLogs: ['id', 'date', 'admin', 'action', 'details'],
  Postbacks: ['id', 'date', 'wall', 'txid', 'username', 'amount', 'revenue', 'status', 'result', 'params'],
  Offerwalls: ['id', 'name', 'category', 'description', 'badge', 'color', 'wallUrl', 'embed', 'active', 'postbackKey', 'postbackParams', 'paramUser', 'paramTx', 'paramAmount', 'amountMultiplier', 'paramPayout', 'paramStatus', 'reversalValues', 'pendingValues', 'paramOffer', 'hashParam', 'hashAlgo', 'hashTemplate', 'secret', 'successResponse', 'sort', 'logo']
};

var CB_DEFAULT_SETTINGS = [
  ['siteName', 'CashBlitz', 'Site name (emails, titles)'],
  ['coinsPerDollar', '1000', 'How many coins equal $1.00'],
  ['signupBonus', '100', 'Coins given on sign up'],
  ['faucetCoins', '5', 'Coins per faucet claim (level 1)'],
  ['faucetMinutes', '60', 'Minutes between faucet claims'],
  ['faucetLevelBonus', '2', 'Extra faucet % per level above 1'],
  ['levelCoins', '5000', 'Lifetime coins needed per level'],
  ['referralPercent', '10', '% of a referral\'s offer earnings paid to the referrer'],
  ['chatMinEarned', '0', 'Lifetime coins needed before a member can chat'],
  ['autoGiftCards', 'true', 'true = gift card requests are paid instantly when a matching code is in stock'],
  ['lbDaily', '2000,1000,500', 'Daily leaderboard prizes in coins (1st,2nd,...)'],
  ['lbWeekly', '10000,5000,2500,1000,500', 'Weekly leaderboard prizes in coins'],
  ['lbMonthly', '', 'Monthly leaderboard prizes in coins (blank = off)'],
  ['dailyGoalTasks', '5', 'Daily Goal: tasks a member must finish today (offers, faucet claims, poll vote)'],
  ['dailyGoalCoins', '500', 'Daily Goal bonus in coins (0 = off)'],
  ['holdOverPts', '4000', 'Offers worth MORE than this many points go on hold (0 = never hold)'],
  ['holdDays', '30', 'Days before held offers are released automatically'],
  ['eventOn', 'false', 'true = the spin event is live (gold Event button in the menu)'],
  ['eventName', 'CashBlitz Launch Event', 'Name of the spin event'],
  ['eventPtsPerSpin', '1000', 'Offer points a member must earn for 1 spin'],
  ['eventPrizes', '1:30,10:25,25:20,50:12,100:7,250:3.5,500:1.5,1000:0.8,5000:0.2', 'Spin prizes as points:weight, comma separated (higher weight = more likely)'],
  ['eventStart', '', 'When the current event started (set automatically when you switch it on)'],
  ['pollQuestion', 'What do you like to earn with most?', 'Daily Bonus Poll question (members can vote once per day)'],
  ['pollOptions', 'Surveys,Games,Apps,Videos', 'Poll answers, comma separated'],
  ['pollCoins', '2', 'Bonus coins for voting in the daily poll (0 = none)'],
  ['adminPin', '', 'PIN code for the admin login keypad (digits; blank = no PIN). Set one!'],
  ['payoutProvider', 'off', 'Instant crypto payouts: off | nowpayments | demo (fake hashes, for testing)'],
  ['instantCryptoLevel', '5', 'Minimum member level for instant crypto cashouts'],
  ['instantCryptoMaxUsd', '20', 'Largest single instant crypto cashout in USD (bigger ones go to manual review)'],
  ['instantCryptoDailyUsd', '50', 'Max instant crypto USD per member per day'],
  ['instantCryptoDailyTotalUsd', '300', 'Max instant crypto USD for the whole site per day'],
  ['instantMinAgeDays', '3', 'Account must be at least this many days old for instant cashouts'],
  ['gbCatalog', 'true', 'true = members pick gift cards (Visa, Amazon, ...) from the Giftbit catalog on Cashout'],
  ['gbTestbed', 'true', 'true = Giftbit Testbed (free test money). Set false after Giftbit approves production'],
  ['gbMinUsd', '1', 'Smallest gift card members can request ($)'],
  ['gbMaxUsd', '100', 'Largest gift card members can request ($)'],
  ['gbFeePercent', '0', 'Extra % in points charged on gift cards'],
  ['gbAutoSend', 'false', 'true = send small gift cards instantly, without admin approval'],
  ['gbAutoMaxUsd', '5', 'Instant send only up to this amount ($)'],
  ['gbAutoLevel', '3', 'Instant send only for members at this level or higher'],
  ['nowSandbox', 'false', 'true = use the NOWPayments sandbox (test) server'],
  ['demoMode', 'false', 'true = the built-in Demo Offerwall can credit coins (testing only)'],
  ['announcement', 'Welcome to CashBlitz! Use promo code WELCOME for free coins.', 'Banner on the Earn page'],
  ['siteUrl', '', 'Public URL of your site (for referral links)'],
  ['postbackBaseUrl', '', 'Where offerwalls send postbacks. Blank = your Apps Script URL (or your relay URL)']
];

var CB_WALL_PRESETS = {
  timewall: {
    name: 'TimeWall', category: 'tasks', badge: 'HOT', color: '#7b3fb8', embed: 'true', sort: '1',
    description: 'Micro-tasks, clicks, surveys and games.',
    postbackParams: 'user={userID}&tx={transactionID}&rev={revenue}&amt={currencyAmount}&type={type}&hash={hash}',
    paramUser: 'user', paramTx: 'tx', paramAmount: 'amt', amountMultiplier: '1', paramPayout: 'rev', paramStatus: 'type',
    reversalValues: 'chargeback', pendingValues: '', paramOffer: '', hashParam: 'hash', hashAlgo: 'sha256', hashTemplate: '{user}{rev}{secret}', successResponse: 'OK',
    help: 'TimeWall: wall link with {user_id} as the user ID. Set your currency so {currencyAmount} = COINS to credit. Hash: sha256(userID + revenue + secret). type=chargeback reverses.'
  },
  lootably: {
    name: 'Lootably', category: 'offers', badge: '', color: '#2e9a12', embed: 'true', sort: '2',
    description: 'Offers, surveys, apps and games.',
    postbackParams: 'user={userID}&tx={transactionID}&ip={ip}&rev={revenue}&amt={currencyReward}&status={status}&offer={offerName}&hash={hash}',
    paramUser: 'user', paramTx: 'tx', paramAmount: 'amt', amountMultiplier: '1', paramPayout: 'rev', paramStatus: 'status',
    reversalValues: '0', pendingValues: '', paramOffer: 'offer', hashParam: 'hash', hashAlgo: 'sha256', hashTemplate: '{user}{ip}{rev}{amt}{secret}', successResponse: '1',
    help: 'Lootably: {user_id} as userID, currencyReward = coins. Hash: sha256(userID + ip + revenue + currencyReward + secret). status 0 = chargeback. Reply must be "1".'
  },
  adgate: {
    name: 'AdGate Media', category: 'offers', badge: '', color: '#e0700b', embed: 'true', sort: '3',
    description: 'Thousands of offers and app installs.',
    postbackParams: 'user={s1}&tx={conversion_id}&amt={points}&rev={payout}&state={state}&offer={offer_name}',
    paramUser: 'user', paramTx: 'tx', paramAmount: 'amt', amountMultiplier: '1', paramPayout: 'rev', paramStatus: 'state',
    reversalValues: 'rejected', pendingValues: 'pending', paramOffer: 'offer', hashParam: '', hashAlgo: 'none', hashTemplate: '', successResponse: 'OK',
    help: 'AdGate: {user_id} in s1. {points} = coins. No hash: the key in the URL protects it; whitelist AdGate IPs in the relay. rejected reverses, pending is logged only.'
  },
  notik: {
    name: 'Notik', category: 'offers', badge: 'NEW', color: '#0f9d8a', embed: 'true', sort: '4',
    description: 'Games, apps, surveys and offers.',
    postbackParams: 'user={user_id}&tx={txn_id}&amt={amount}&rev={payout}&offer={offer_name}',
    paramUser: 'user', paramTx: 'tx', paramAmount: 'amt', amountMultiplier: '1', paramPayout: 'rev', paramStatus: '',
    reversalValues: '', pendingValues: '', paramOffer: 'offer', hashParam: '', hashAlgo: 'none', hashTemplate: '', successResponse: '1',
    help: 'Notik: wall link with {user_id} as the user ID; set your app currency so {amount} = COINS. Hash check is off (the secret key in the URL protects the postback). Negative {amount} = chargeback.'
  },
  custom: {
    name: '', category: 'offers', badge: '', color: '#1667b8', embed: 'true', sort: '9', description: '',
    postbackParams: 'user={USER_MACRO}&tx={TRANSACTION_ID_MACRO}&amt={REWARD_MACRO}&status={STATUS_MACRO}&hash={HASH_MACRO}',
    paramUser: 'user', paramTx: 'tx', paramAmount: 'amt', amountMultiplier: '1', paramPayout: '', paramStatus: 'status',
    reversalValues: '', pendingValues: '', paramOffer: '', hashParam: 'hash', hashAlgo: 'none', hashTemplate: '', successResponse: '1',
    help: 'Any network: map our names (user, tx, amt, status, hash...) to its macros. Write the hash formula with {our_names} and {secret}.'
  }
};

function CB_Core(store, env) {
  var DAY = 86400000, MIN = 60000;
  var EARN = { offer: 1, faucet: 1, promo: 1, referral: 1, bonus: 1, prize: 1, chargeback: 1 };
  var _settings = null;

  function num(x) { var n = parseFloat(x); return isNaN(n) ? 0 : n; }
  function r2(x) { return Math.round(num(x) * 100) / 100; }
  function str(x) { return x == null ? '' : String(x); }
  function lc(x) { return str(x).toLowerCase(); }
  function now() { return env.now(); }
  function newId(p) { return p + now().toString(36) + env.rand(5); }
  function fail(m) { var e = new Error(m); e.userMsg = true; throw e; }
  function byId(t, id) { var a = store.all(t); for (var i = 0; i < a.length; i++) if (str(a[i].id) === str(id)) return a[i]; return null; }
  function newest(a, k) { return a.slice().sort(function (x, y) { return num(y[k || 'date']) - num(x[k || 'date']); }); }
  function dayStart(t) { return Math.floor(t / DAY) * DAY; }
  function mask(n) { n = str(n); return n.length <= 3 ? n[0] + '**' : n.slice(0, 3) + '***'; }

  function settings() {
    if (!_settings) { _settings = {}; store.all('Settings').forEach(function (r) { _settings[str(r.id)] = str(r.value); }); }
    return _settings;
  }
  function S(k) { var v = settings()[k]; if (v === undefined) CB_DEFAULT_SETTINGS.forEach(function (d) { if (d[0] === k) v = d[1]; }); return v; }
  function cpd() { return num(S('coinsPerDollar')) || 1000; }
  function usd(c) { return Math.round(num(c) / cpd() * 100) / 100; }

  function userLevel(u) { var o = Math.floor(num(u.levelOverride)); return o >= 1 ? Math.min(100, o) : levelOf(u.lifetime); }
  function levelOf(lifetime) { var per = num(S('levelCoins')) || 5000; return Math.min(100, 1 + Math.floor(Math.max(num(lifetime), 0) / per)); }
  function faucetAmount(u) { return r2(num(S('faucetCoins')) * (1 + (userLevel(u) - 1) * num(S('faucetLevelBonus')) / 100)); }

  function pub(u, admin) {
    if (!u) return null;
    var per = num(S('levelCoins')) || 5000, lt = num(u.lifetime), lvl = userLevel(u);
    var o = {
      id: str(u.id), username: str(u.username), email: str(u.email), role: str(u.role), status: str(u.status),
      balance: r2(u.balance), lifetime: r2(lt), level: lvl, levelPct: lvl >= 100 ? 100 : Math.floor((lt % per) / per * 100), nextLevelAt: lvl * per,
      referrer: str(u.referrer), joined: num(u.joined), lastLogin: num(u.lastLogin),
      faucetReadyAt: num(u.lastFaucet) ? num(u.lastFaucet) + num(S('faucetMinutes')) * MIN : 0, faucetAmount: faucetAmount(u),
      refCode: str(u.refCode) || str(u.username), hideLevel: str(u.hideLevel) === 'true', levelOverride: Math.floor(num(u.levelOverride)) || 0
    };
    if (admin) o.note = str(u.note);
    return o;
  }
  function log(admin, action, details) { store.insert('AdminLogs', { id: newId('L'), date: now(), admin: admin, action: action, details: details }); }

  // ---- coins ----
  function credit(u, type, desc, amount, ref) {
    amount = r2(amount);
    store.insert('Transactions', { id: newId('T'), userId: u.id, username: u.username, type: type, description: desc, amount: amount, status: 'Credited', date: now(), ref: ref || '' });
    applyCredit(u, type, amount, ref);
  }
  /* Balance, lifetime and referral effects of a credited amount. */
  function applyCredit(u, type, amount, ref) {
    var patch = { balance: r2(num(u.balance) + amount) };
    if (EARN[type] && (amount > 0 || type === 'chargeback')) patch.lifetime = r2(num(u.lifetime) + amount);
    store.update('Users', u.id, patch);
    for (var k in patch) u[k] = patch[k];
    if (type === 'offer' && amount > 0 && u.referrer) {
      var rf = findUser(u.referrer), amt = r2(amount * num(S('referralPercent')) / 100);
      if (rf && amt > 0 && str(rf.status) !== 'banned') credit(rf, 'referral', 'Referral bonus from ' + u.username, amt, u.id + '|' + (ref || ''));
    }
  }
  function findByRef(k) {
    k = lc(k).trim(); if (!k) return null;
    var a = store.all('Users');
    for (var i = 0; i < a.length; i++) if (lc(a[i].refCode) === k) return a[i];
    return findUser(k);
  }
  function findUser(k) {
    k = lc(k); var a = store.all('Users');
    for (var i = 0; i < a.length; i++) if (lc(a[i].username) === k || lc(a[i].email) === k || lc(a[i].id) === k) return a[i];
    return null;
  }

  // ---- sessions ----
  function makeSession(u, scope) {
    var token = 't_' + env.rand(32);
    store.insert('Sessions', { id: token, userId: u.id, expires: now() + (scope === 'admin' ? 1 : 30) * DAY, scope: scope || '' });
    store.update('Users', u.id, { lastLogin: now() });
    return token;
  }
  function auth(p, needAdmin) {
    var s = byId('Sessions', p.token);
    if (!s || num(s.expires) < now()) fail('Please log in first.');
    var u = byId('Users', s.userId);
    if (!u) fail('Please log in first.');
    if (str(u.status) === 'banned') fail('Your account has been suspended. Contact support.');
    if (needAdmin && str(u.role) !== 'admin') fail('Admins only.');
    if (needAdmin && str(s.scope) !== 'admin') fail('Please log in to the admin panel.');
    if (now() - num(u.lastLogin) > 5 * MIN) { store.update('Users', u.id, { lastLogin: now() }); u.lastLogin = now(); }
    return u;
  }
  function hashPw(salt, pw) { return 'h_' + env.hash(salt + ':' + pw); }

  // ---- views ----
  function rewardView(r) {
    return { id: str(r.id), name: str(r.name), category: str(r.category), minCoins: num(r.minCoins), feeCoins: num(r.feeCoins),
      denoms: str(r.denoms).split(',').map(num).filter(Boolean), field: str(r.field), color: str(r.color) || '#555', active: str(r.active) === 'true', sort: num(r.sort), logo: str(r.logo), payCurrency: payCur(r), instant: !!payCur(r) && payoutsOn() };
  }
  function rewardsSorted() { return store.all('Rewards').map(rewardView).sort(function (a, b) { return a.sort - b.sort; }); }
  function wdView(w, forUser) {
    var o = { id: str(w.id), username: str(w.username), userId: str(w.userId), reward: str(w.reward), rewardName: str(w.rewardName), coins: r2(w.coins), usd: r2(w.usd), fee: r2(w.fee),
      address: str(w.address), status: str(w.status), requested: num(w.requested), processed: num(w.processed), note: str(w.note),
      payoutId: str(w.payoutId), txHash: str(w.txHash), currency: str(w.currency), cryptoAmount: str(w.cryptoAmount), giftLink: str(w.giftLink) };
    if (!forUser) { var rw = byId('Rewards', w.reward), cur = rw ? payCur(rw) : ''; o.cryptoCur = cur; o.canSend = !!cur && adminCanSend();
      o.gbBrand = str(w.gbBrand);
      var u = byId('Users', w.userId); o.userStatus = u ? str(u.status) : '?'; o.userLifetime = u ? r2(u.lifetime) : 0; o.userBalance = u ? r2(u.balance) : 0; }
    return o;
  }
  function chatView(c) { var u = findUser(c.username); return { id: str(c.id), username: str(c.username), message: str(c.message), date: num(c.date), level: u && str(u.hideLevel) !== 'true' ? userLevel(u) : 0, admin: !!u && str(u.role) === 'admin' }; }

  // ---- instant crypto payouts (NOWPayments) ----
  var KNOWN_COINS = { btc: 1, ltc: 1, doge: 1, sol: 1, eth: 1, trx: 1, bch: 1, xrp: 1, usdttrc20: 1, usdterc20: 1, usdc: 1, bnbbsc: 1, ton: 1 };
  function payCur(r) { var c = lc(r.payCurrency).trim(); if (c) return c; return str(r.category) === 'crypto' && KNOWN_COINS[lc(r.id)] ? lc(r.id) : ''; }
  function secret(k) { return env.secret ? str(env.secret(k)) : ''; }
  function npReady() { return !!env.http && !!(secret('NOW_API_KEY') && secret('NOW_EMAIL') && secret('NOW_PASSWORD')); }
  /* payoutsOn = members get automatic instant payouts. Admin "Pay" can send even when this is off. */
  function payoutsOn() { var p = S('payoutProvider'); return p === 'demo' || (p === 'nowpayments' && npReady()); }
  function adminCanSend() { return S('payoutProvider') === 'demo' || npReady(); }
  function npCall(method, path, body, jwt) {
    var h = { 'x-api-key': secret('NOW_API_KEY') };
    if (jwt) h.Authorization = 'Bearer ' + jwt;
    var base = S('nowSandbox') === 'true' ? 'https://api-sandbox.nowpayments.io/v1' : 'https://api.nowpayments.io/v1';
    var r = env.http({ method: method, url: base + path, headers: h, body: body ? JSON.stringify(body) : null }), j;
    try { j = JSON.parse(r.body); } catch (e) { j = { message: str(r.body).slice(0, 200) }; }
    if (r.status >= 300) {
      var raw = str(r.body).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
      var er = new Error('NOWPayments ' + method.toUpperCase() + ' ' + path.split('?')[0] + ' (' + (S('nowSandbox') === 'true' ? 'sandbox' : 'live') + ' server) failed: HTTP ' + r.status + (j.message ? ' — ' + j.message : raw ? ' — ' + raw : ''));
      if (r.status === 429) er.message += '. NOWPayments has paused logins for a while after too many attempts — wait 15-30 minutes, then try once.';
      er.status = r.status; throw er;
    }
    return j;
  }
  /* NOWPayments login tokens last 5 minutes; reuse one for 4 minutes so we don't hit their /auth rate limit. */
  var jwtMem = null;
  function npToken() {
    if (jwtMem && now() - jwtMem.at < 4 * 60000) return jwtMem.t;
    var c = env.secret ? str(env.secret('NOW_JWT')).split('|') : [];
    if (c.length === 2 && now() - num(c[0]) < 4 * 60000 && c[1]) { jwtMem = { at: num(c[0]), t: c[1] }; return c[1]; }
    var t = str(npCall('POST', '/auth', { email: secret('NOW_EMAIL'), password: secret('NOW_PASSWORD') }).token);
    jwtMem = { at: now(), t: t }; if (env.secret && t) env.secret('NOW_JWT', now() + '|' + t);
    return t;
  }
  /* Address formats we can recognise locally. A well-formed address is never blocked just because
     the NOWPayments validate call errored (it can fail for account/auth reasons, not only bad addresses). */
  var ADDR_RE = { ltc: /^(ltc1[ac-hj-np-z02-9]{20,90}|[LM3][a-km-zA-HJ-NP-Z1-9]{25,40})$/, btc: /^(bc1[ac-hj-np-z02-9]{20,90}|[13][a-km-zA-HJ-NP-Z1-9]{25,40})$/,
    doge: /^[DA9][a-km-zA-HJ-NP-Z1-9]{25,40}$/, sol: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, eth: /^0x[0-9a-fA-F]{40}$/, trx: /^T[1-9A-HJ-NP-Za-km-z]{33}$/ };
  function checkAddress(address, cur) {
    var re = ADDR_RE[cur], looksOk = re ? re.test(address) : null;
    if (looksOk === false) fail('That doesn\'t look like a valid ' + cur.toUpperCase() + ' address: ' + address);
    try { npCall('POST', '/payout/validate-address', { address: address, currency: cur, extra_id: null }); }
    catch (e) {
      log('system', 'Address check warning', cur + ' ' + address + ': ' + e.message);
      if (!looksOk && e.status === 400) fail('NOWPayments rejected this ' + cur.toUpperCase() + ' address (' + e.message + ').');
    }
  }
  function instantCheck(u, r, usdValue) {
    if (!payoutsOn() || !payCur(r)) return 'off';
    if (str(u.status) !== 'active') return 'Account under review — manual payout.';
    if (userLevel(u) < num(S('instantCryptoLevel'))) return 'Instant crypto unlocks at level ' + num(S('instantCryptoLevel')) + '.';
    if (now() - num(u.joined) < num(S('instantMinAgeDays')) * DAY) return 'Account too new for instant payouts.';
    if (usdValue > num(S('instantCryptoMaxUsd'))) return 'Above the instant limit — manual payout.';
    var t0 = dayStart(now()), mine = 0, all = 0;
    store.all('Withdrawals').forEach(function (w) { if (str(w.payoutId) && num(w.requested) >= t0 && str(w.status) !== 'Denied') { all += num(w.usd); if (str(w.userId) === str(u.id)) mine += num(w.usd); } });
    if (mine + usdValue > num(S('instantCryptoDailyUsd'))) return 'Daily instant limit reached — manual payout.';
    if (all + usdValue > num(S('instantCryptoDailyTotalUsd'))) return 'Site instant limit reached for today — manual payout.';
    return 'ok';
  }
  /* Sends the crypto. Returns {payoutId, cryptoAmount, currency, txHash?} or throws. */
  function sendCrypto(w, cur) {
    if (S('payoutProvider') === 'demo') return { payoutId: 'DEMO-' + env.rand(10), currency: cur, cryptoAmount: '' };
    var est = npCall('GET', '/estimate?amount=' + encodeURIComponent(w.usd) + '&currency_from=usd&currency_to=' + encodeURIComponent(cur));
    var amt = Math.floor(num(est.estimated_amount) * 1e6) / 1e6;
    if (!(amt > 0)) throw new Error('Could not price ' + cur.toUpperCase() + '.');
    var jwt = npToken();
    var res = npCall('POST', '/payout', { withdrawals: [{ address: str(w.address), currency: cur, amount: amt }] }, jwt);
    var batch = str(res.id || (res.withdrawals && res.withdrawals[0] && res.withdrawals[0].batch_withdrawal_id));
    if (!batch) throw new Error('NOWPayments did not return a payout ID.');
    var out = { payoutId: batch, currency: cur, cryptoAmount: str(amt) };
    if (secret('NOW_2FA_SECRET') && env.totp) {
      try { npCall('POST', '/payout/' + batch + '/verify', { verification_code: env.totp(secret('NOW_2FA_SECRET')) }, jwt); }
      catch (e) { out.verifyError = e.message; }
    } else out.verifyError = 'No 2FA secret saved — verify this payout in your NOWPayments dashboard.';
    return out;
  }
  function setWithdrawStatus(w, st, patch) {
    patch = patch || {}; patch.status = st; if (st !== 'Processing' && st !== 'Pending') patch.processed = now();
    store.update('Withdrawals', w.id, patch);
    store.all('Transactions').forEach(function (t) { if (str(t.type) === 'withdraw' && str(t.ref) === str(w.id)) store.update('Transactions', t.id, { status: st === 'Denied' ? 'Refunded' : st }); });
  }
  function applyPayoutStatus(w, st, hash) {
    var changed = 0; st = str(st).toUpperCase(); hash = str(hash);
    if (hash && hash !== str(w.txHash)) { store.update('Withdrawals', w.id, { txHash: hash }); w.txHash = hash; changed++; }
    if (st === 'FINISHED') { setWithdrawStatus(w, 'Paid', { txHash: hash || str(w.txHash) }); changed++; mailPaid(w); }
    else if (st === 'FAILED' || st === 'REJECTED' || st === 'EXPIRED') {
      var u = byId('Users', w.userId); if (u) store.update('Users', u.id, { balance: r2(num(u.balance) + num(w.coins)) });
      setWithdrawStatus(w, 'Denied', { note: 'Payout failed at the network (' + st + '). Coins returned to your balance.' }); changed++;
    }
    return changed;
  }
  function mailPaid(w) {
    var u = byId('Users', w.userId), f = byId('Withdrawals', w.id);
    try { if (u) env.sendMail(str(u.email), S('siteName') + ' withdrawal sent', 'Hi ' + u.username + ',\n\nYour ' + str(w.rewardName) + ' withdrawal was sent.\nTransaction: ' + str(f && f.txHash) + '\n\n— ' + S('siteName')); } catch (e) {}
  }
  /* Checks every Processing payout and records its blockchain hash when sent. */
  function syncPayouts(filterUserId) {
    if (!filterUserId) { try { releaseDue(); } catch (e) {} }
    var list = store.all('Withdrawals').filter(function (w) { return str(w.status) === 'Processing' && str(w.payoutId) && (!filterUserId || str(w.userId) === str(filterUserId)); });
    if (!list.length) return 0;
    var jwt = null, changed = 0;
    list.forEach(function (w) {
      try {
        if (str(w.payoutId).indexOf('DEMO-') === 0) { setWithdrawStatus(w, 'Paid', { txHash: env.hash(str(w.id) + ':' + now()) }); changed++; return; }
        if (!npReady()) return;
        jwt = jwt || npToken();
        var r = npCall('GET', '/payout/' + encodeURIComponent(str(w.payoutId)), null, jwt);
        var items = r.withdrawals || (Array.isArray(r) ? r : [r]), it = items[0] || {};
        changed += applyPayoutStatus(w, str(it.status || r.status), str(it.hash || r.hash));
      } catch (e) { /* try again next sync */ }
    });
    return changed;
  }


  // ---- leaderboard ----
  var PERIODS = { daily: 'lbDaily', weekly: 'lbWeekly', monthly: 'lbMonthly', alltime: '' };
  function lbWindow(period, back) {
    var t = now();
    if (period === 'alltime') return [0, 8.64e15];
    if (period === 'weekly') { var di = Math.floor(t / DAY), s = (di - (di + 3) % 7) * DAY - back * 7 * DAY; return [s, s + 7 * DAY]; }
    if (period === 'monthly') { var d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth() - back; return [Date.UTC(y, m, 1), Date.UTC(y, m + 1, 1)]; }
    var s0 = dayStart(t) - back * DAY; return [s0, s0 + DAY];
  }
  function prizes(period) { if (!PERIODS[period]) return []; return str(S(PERIODS[period])).split(',').map(num).filter(function (x) { return x > 0; }); }
  function standings(period, back, limit) {
    var w = lbWindow(period, back), sum = {}, names = {};
    store.all('Transactions').forEach(function (t) {
      if (str(t.type) === 'offer' && str(t.status) === 'Credited' && num(t.date) >= w[0] && num(t.date) < w[1]) { sum[t.userId] = (sum[t.userId] || 0) + num(t.amount); names[t.userId] = str(t.username); }
    });
    var pz = prizes(period);
    var rows = Object.keys(sum).filter(function (id) { var u = byId('Users', id); return u && str(u.status) !== 'banned' && str(u.role) !== 'admin'; })
      .map(function (id) { return { userId: id, username: names[id], coins: r2(sum[id]) }; })
      .sort(function (a, b) { return b.coins - a.coins; });
    rows.forEach(function (r, i) { r.rank = i + 1; r.prize = pz[i] || 0; });
    return { period: period, start: w[0], end: w[1], prizes: pz, rows: limit ? rows.slice(0, limit) : rows };
  }

  var A = {};

  // ===== public =====
  A.publicStats = function () {
    var paid = store.all('Withdrawals').filter(function (p) { return str(p.status) === 'Paid'; });
    var tx = store.all('Transactions'), offers = tx.filter(function (t) { return str(t.type) === 'offer' && str(t.status) === 'Credited'; });
    var feed = newest(tx.filter(function (t) { return ['offer', 'prize'].indexOf(str(t.type)) >= 0 && num(t.amount) > 0; })).slice(0, 14)
      .map(function (t) { return { username: str(t.username), what: str(t.description).split(':')[0].slice(0, 30), coins: r2(t.amount), date: num(t.date) }; });
    var users = store.all('Users'), t0 = now();
    return {
      members: users.length, newToday: users.filter(function (u) { return num(u.joined) >= dayStart(t0); }).length, online: Math.max(1, users.filter(function (u) { return t0 - num(u.lastLogin) < 15 * MIN; }).length),
      completedOffers: offers.length, earnedUsd: usd(offers.reduce(function (a, t) { return a + num(t.amount); }, 0)),
      paidUsd: r2(paid.reduce(function (a, p) { return a + num(p.usd); }, 0)),
      event: { on: S('eventOn') === 'true', name: S('eventName') },
      coinsPerDollar: cpd(), signupBonus: num(S('signupBonus')), referralPercent: num(S('referralPercent')), siteName: S('siteName'),
      feed: feed,
      withdrawals: newest(paid, 'processed').slice(0, 8).map(function (p) { return { username: mask(p.username), rewardName: str(p.rewardName), usd: r2(p.usd), date: num(p.processed) }; }),
      walls: wallsSorted().filter(function (w) { return str(w.active) === 'true' && str(w.wallUrl); }).map(function (w) { return { name: str(w.name), category: str(w.category) || 'offers', color: str(w.color) }; }),
      rewards: rewardsSorted().filter(function (r) { return r.active; }).map(function (r) { return { name: r.name, category: r.category, color: r.color, logo: r.logo, min: r.denoms[0] || r.minCoins }; })
    };
  };
  A.register = function (p) {
    var username = str(p.username).trim(), email = str(p.email).trim(), pw = str(p.password);
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) fail('Username must be 3–20 letters, numbers or underscores.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Please enter a valid email address.');
    if (pw.length < 6) fail('Password must be at least 6 characters.');
    if (findUser(username)) fail('That username is taken.');
    if (findUser(email)) fail('That email is already registered.');
    var ref = p.ref ? findByRef(p.ref) : null, salt = env.rand(16);
    var u = { id: newId('U'), username: username, email: email, passHash: hashPw(salt, pw), salt: salt, role: 'member', balance: 0, lifetime: 0,
      referrer: ref ? str(ref.username) : '', status: 'active', joined: now(), lastLogin: now(), lastFaucet: '', note: '' };
    store.insert('Users', u);
    if (num(S('signupBonus')) > 0) credit(u, 'bonus', 'Sign up bonus', num(S('signupBonus')));
    return { token: makeSession(u), user: pub(u) };
  };
  A.login = function (p) {
    var u = findUser(str(p.username).trim());
    if (!u || hashPw(str(u.salt), str(p.password)) !== str(u.passHash)) fail('Wrong username or password.');
    if (str(u.status) === 'banned') fail('Your account has been suspended. Contact support.');
    return { token: makeSession(u), user: pub(u) };
  };
  A.adminLogin = function (p) {
    var u = findUser(str(p.username).trim());
    if (!u || hashPw(str(u.salt), str(p.password)) !== str(u.passHash) || str(u.role) !== 'admin') fail('Wrong username or password.');
    var pin = str(S('adminPin')).trim();
    if (pin && str(p.pin).trim() !== pin) { log(str(u.username), 'Admin login failed', 'wrong PIN'); fail('Wrong PIN code.'); }
    log(str(u.username), 'Admin login', 'ok');
    return { token: makeSession(u, 'admin'), user: pub(u, true), pinRequired: !!pin };
  };
  A.logout = function (p) { if (p.token && byId('Sessions', p.token)) store.remove('Sessions', p.token); return true; };
  function pollKey() { return 'P' + dayStart(now()) + ':' + env.hash(S('pollQuestion')).slice(0, 8); }
  A.poll = function (p) {
    var u = null; try { u = p.token ? auth(p) : null; } catch (e) {}
    var key = pollKey(), opts = str(S('pollOptions')).split(',').map(function (o) { return o.trim(); }).filter(Boolean), counts = opts.map(function () { return 0; }), mine = null, total = 0;
    store.all('PollVotes').forEach(function (v) { if (str(v.poll) === key) { var c = num(v.choice); if (counts[c] != null) { counts[c]++; total++; } if (u && str(v.userId) === str(u.id)) mine = c; } });
    return { question: S('pollQuestion'), coins: num(S('pollCoins')), voted: mine, total: total,
      options: opts.map(function (o, i) { return { label: o, votes: counts[i], pct: total ? Math.round(counts[i] / total * 100) : 0 }; }) };
  };
  A.pollVote = function (p) {
    var u = auth(p), key = pollKey(), opts = str(S('pollOptions')).split(',').filter(function (o) { return o.trim(); }), c = Math.floor(num(p.choice));
    if (c < 0 || c >= opts.length) fail('Pick an answer first.');
    if (byId('PollVotes', u.id + ':' + key)) fail('You already voted today. Come back tomorrow!');
    store.insert('PollVotes', { id: u.id + ':' + key, userId: u.id, poll: key, choice: c, date: now() });
    if (num(S('pollCoins')) > 0) credit(u, 'bonus', 'Daily Bonus Poll', num(S('pollCoins')), key);
    var r = A.poll(p); r.user = pub(byId('Users', u.id)); return r;
  };
  A.contact = function (p) {
    var name = str(p.name).trim(), email = str(p.email).trim(), msg = str(p.message).trim();
    if (!name || !/@/.test(email) || msg.length < 5) fail('Please fill in your name, a valid email and a message.');
    store.insert('Tickets', { id: newId('K'), name: name.slice(0, 80), email: email.slice(0, 120), subject: str(p.subject).slice(0, 120), message: msg.slice(0, 3000), status: 'Open', date: now() });
    return true;
  };
  A.chatList = function () { return newest(store.all('Chat')).slice(0, 40).reverse().map(chatView); };
  A.leaderboard = function (p) {
    var period = PERIODS.hasOwnProperty(str(p.period)) ? str(p.period) : 'daily', u = null;
    try { u = p.token ? auth(p) : null; } catch (e) {}
    var all = standings(period, 0), mine = null;
    if (u) all.rows.forEach(function (r) { if (r.userId === str(u.id)) mine = { rank: r.rank, coins: r.coins }; });
    var prev = standings(period, 1, 3);
    function strip(r) { return { rank: r.rank, username: r.username, coins: r.coins, prize: r.prize }; }
    return { period: period, end: all.end, prizes: all.prizes, rows: all.rows.slice(0, 15).map(strip), mine: mine, previous: prev.rows.map(strip) };
  };

  // ===== member =====
  A.me = function (p) {
    var u = auth(p);
    var wds = store.all('Withdrawals').filter(function (w) { return str(w.userId) === str(u.id); });
    var dash = { pendingUsd: r2(wds.filter(function (w) { return ['Pending', 'Processing'].indexOf(str(w.status)) >= 0; }).reduce(function (a, w) { return a + num(w.usd); }, 0)),
      paidUsd: r2(wds.filter(function (w) { return str(w.status) === 'Paid'; }).reduce(function (a, w) { return a + num(w.usd); }, 0)) };
    return { user: pub(u), dash: dash, instant: { on: payoutsOn(), level: num(S('instantCryptoLevel')), maxUsd: num(S('instantCryptoMaxUsd')) }, announcement: S('announcement'), coinsPerDollar: cpd(), faucetMinutes: num(S('faucetMinutes')), referralPercent: num(S('referralPercent')), siteUrl: S('siteUrl'), now: now(), giftCatalog: gbInfo() };
  };
  A.faucet = function (p) {
    var u = auth(p), t = now(), wait = num(u.lastFaucet) + num(S('faucetMinutes')) * MIN - t;
    if (num(u.lastFaucet) && wait > 0) fail('The faucet refills in ' + Math.ceil(wait / MIN) + ' min.');
    var amt = faucetAmount(u);
    store.update('Users', u.id, { lastFaucet: t }); u.lastFaucet = t;
    credit(u, 'faucet', 'Faucet claim', amt);
    return { coins: amt, user: pub(u) };
  };
  function goalState(u) {
    var t0 = dayStart(now()), done = 0, claimed = false, key = 'goal:' + t0;
    store.all('Transactions').forEach(function (t) {
      if (str(t.userId) !== str(u.id) || num(t.date) < t0) return;
      var ty = str(t.type);
      if (ty === 'offer' && num(t.amount) > 0) done++;
      else if (ty === 'faucet') done++;
      else if (ty === 'bonus' && str(t.description) === 'Daily Bonus Poll') done++;
      else if (ty === 'bonus' && str(t.ref) === key) claimed = true;
    });
    var need = Math.max(1, num(S('dailyGoalTasks'))), coins = num(S('dailyGoalCoins'));
    return { done: Math.min(done, need), need: need, coins: coins, claimed: claimed, ready: done >= need && !claimed && coins > 0, key: key };
  }
  A.dailyGoal = function (p) { var g = goalState(auth(p)); delete g.key; return g; };
  A.claimGoal = function (p) {
    var u = auth(p), g = goalState(u);
    if (!(g.coins > 0)) fail('The daily goal bonus is turned off.');
    if (g.claimed) fail('You already claimed today\'s bonus. Come back tomorrow!');
    if (g.done < g.need) fail('Finish ' + (g.need - g.done) + ' more task(s) first.');
    credit(u, 'bonus', 'Daily Goal bonus', g.coins, g.key);
    var r = goalState(u); delete r.key; r.user = pub(u); return r;
  };
  A.redeemPromo = function (p) {
    var u = auth(p), code = str(p.code).trim().toUpperCase(), pc = byId('PromoCodes', code);
    if (!pc || str(pc.active) !== 'true') fail('That promo code is not valid.');
    if (str(pc.expires) && now() > Date.parse(str(pc.expires)) + DAY) fail('That promo code has expired.');
    if (num(pc.maxUses) > 0 && num(pc.uses) >= num(pc.maxUses)) fail('That promo code has been used up.');
    if (store.all('Transactions').some(function (t) { return str(t.userId) === str(u.id) && str(t.type) === 'promo' && str(t.ref) === code; })) fail('You already used this code.');
    store.update('PromoCodes', code, { uses: num(pc.uses) + 1 });
    credit(u, 'promo', 'Promo code ' + code, num(pc.coins), code);
    return { coins: num(pc.coins), user: pub(u) };
  };
  A.transactions = function (p) {
    var u = auth(p);
    return newest(store.all('Transactions').filter(function (t) { return str(t.userId) === str(u.id); })).slice(0, 150)
      .map(function (t) { return { type: str(t.type), description: str(t.description), amount: r2(t.amount), status: str(t.status), date: num(t.date) }; });
  };
  A.rewards = function (p) { auth(p); return rewardsSorted(); };
  A.syncMyPayouts = function (p) { var u = auth(p); syncPayouts(u.id); return A.myWithdrawals(p); };
  A.myWithdrawals = function (p) { var u = auth(p); return newest(store.all('Withdrawals').filter(function (x) { return str(x.userId) === str(u.id); }), 'requested').map(function (w) { return wdView(w, true); }); };
  A.withdraw = function (p) {
    try { releaseDue(); } catch (e) {}
    if (str(p.reward) === 'giftbit') return withdrawGiftbit(auth(p), p);
    var u = auth(p), rw = byId('Rewards', p.reward);
    if (!rw || str(rw.active) !== 'true') fail('Please choose a reward.');
    var r = rewardView(rw), coins = r2(p.coins), address = str(p.address).trim();
    if (r.denoms.length && r.denoms.indexOf(coins) < 0) fail('Pick one of the listed amounts.');
    if (coins < r.minCoins) fail('The minimum for ' + r.name + ' is ' + r.minCoins + ' coins.');
    var value = coins; coins = r2(value + r.feeCoins);
    if (coins > r2(u.balance)) fail('You need ' + coins + ' coins (including the ' + r.feeCoins + ' coin fee).');
    if (r.field && address.length < 4) fail('Please enter your ' + r.field + '.');
    var w = { id: newId('W'), userId: u.id, username: u.username, reward: r.id, rewardName: r.name, coins: coins, usd: usd(value), fee: r.feeCoins,
      address: address.slice(0, 300), status: 'Pending', requested: now(), processed: '', note: '' };
    var cur = payCur(r), instant = cur ? instantCheck(u, r, w.usd) : 'off';
    if (instant === 'ok' && S('payoutProvider') === 'nowpayments') {
      checkAddress(address, cur);
    }
    var card = null;
    if (S('autoGiftCards') === 'true' && str(u.status) === 'active') card = store.all('GiftCards').filter(function (g) { return str(g.status) === 'Available' && str(g.reward) === r.id && r2(g.coins) === value; })[0];
    if (card) { w.status = 'Paid'; w.processed = now(); w.note = 'Your code: ' + str(card.code); store.update('GiftCards', card.id, { status: 'Assigned', assignedTo: u.username, date: now() }); }
    store.insert('Withdrawals', w);
    store.insert('Transactions', { id: newId('T'), userId: u.id, username: u.username, type: 'withdraw', description: 'Withdraw — ' + r.name, amount: -coins, status: w.status, date: now(), ref: w.id });
    var nb = r2(num(u.balance) - coins); store.update('Users', u.id, { balance: nb }); u.balance = nb;
    var instantMsg = '';
    if (instant === 'ok' && !card) {
      try {
        var sent = sendCrypto(w, cur);
        var patch = { payoutId: sent.payoutId, currency: sent.currency, cryptoAmount: sent.cryptoAmount, note: sent.verifyError ? 'Sending — waiting for 2FA verification.' : 'Sending instantly — transaction hash appears shortly.' };
        setWithdrawStatus(w, 'Processing', patch); for (var pk in patch) w[pk] = patch[pk]; w.status = 'Processing';
        if (sent.verifyError) log('system', 'Payout needs verification', w.id + ': ' + sent.verifyError);
        if (S('payoutProvider') === 'demo') { syncPayouts(u.id); var fresh = byId('Withdrawals', w.id); for (var fk in fresh) w[fk] = fresh[fk]; }
      } catch (e) {
        store.update('Withdrawals', w.id, { note: 'Queued for manual payout.' }); w.note = 'Queued for manual payout.';
        log('system', 'Instant payout failed', w.id + ' ' + str(w.username) + ': ' + e.message);
      }
    } else if (cur && instant !== 'off' && instant !== 'ok') instantMsg = instant;
    return { withdrawal: wdView(w, true), user: pub(u), instant: !!card || str(w.status) === 'Paid', processing: str(w.status) === 'Processing', instantMsg: instantMsg };
  };
  A.myOffers = function (p) {
    var u = auth(p), mine = function (t) { return str(t.userId) === str(u.id); };
    var tx = newest(store.all('Transactions').filter(mine));
    function v(t) { return { description: str(t.description), amount: r2(t.amount), status: str(t.status), date: num(t.date) }; }
    var held = newest(store.all('Transactions').filter(function (t) { return mine(t) && str(t.status) === 'Held'; })).map(function (t) { return { description: str(t.description), amount: r2(t.amount), status: 'Held', date: num(t.date), releaseAt: num(t.releaseAt) }; })
      .concat(newest(store.all('Postbacks').filter(function (b) { return lc(b.username) === lc(u.username) && str(b.status) === 'pending' && str(b.result).indexOf('OK') === 0; }))
      .map(function (b) { var w = byId('Offerwalls', b.wall); return { description: (w ? str(w.name) : str(b.wall)) + ' — waiting for the network', amount: r2(b.amount), status: 'Pending', date: num(b.date) }; }));
    return {
      completed: tx.filter(function (t) { return ['offer', 'faucet', 'promo', 'referral', 'prize', 'bonus'].indexOf(str(t.type)) >= 0; }).slice(0, 100).map(v),
      held: held.slice(0, 100),
      chargebacks: tx.filter(function (t) { return str(t.type) === 'chargeback'; }).slice(0, 100).map(v),
      referralEarned: r2(tx.filter(function (t) { return str(t.type) === 'referral'; }).reduce(function (a, t) { return a + num(t.amount); }, 0)),
      referred: store.all('Users').filter(function (x) { return lc(x.referrer) === lc(u.username); }).length
    };
  };
  A.notifications = function (p) {
    var u = auth(p), out = [], NT = { offer: 'Offer Credited', faucet: 'Faucet Claimed', promo: 'Promo Code', referral: 'Referral Bonus', prize: 'Leaderboard Prize', bonus: 'Bonus', adjust: 'Balance Adjusted', chargeback: 'Chargeback' };
    store.all('Transactions').forEach(function (t) {
      if (str(t.userId) === str(u.id) && NT[str(t.type)]) out.push({ title: NT[str(t.type)], text: str(t.description) + ' (' + (num(t.amount) > 0 ? '+' : '') + r2(t.amount) + ' coins)', date: num(t.date) });
    });
    store.all('Withdrawals').forEach(function (w) {
      if (str(w.userId) === str(u.id) && num(w.processed)) out.push({ title: 'Withdraw ' + (str(w.status) === 'Paid' ? 'Approved' : str(w.status)), text: 'Your ' + str(w.rewardName) + ' withdrawal for ' + r2(w.coins) + ' coins was ' + lc(w.status) + '.', date: num(w.processed) });
    });
    return out.sort(function (x, y) { return y.date - x.date; }).slice(0, 20);
  };
  A.chatSend = function (p) {
    var u = auth(p), m = str(p.message).replace(/\s+/g, ' ').trim();
    if (!m) fail('Type a message first.');
    if (str(u.status) === 'muted') fail('You are muted in chat.');
    if (str(u.role) !== 'admin' && num(u.lifetime) < num(S('chatMinEarned'))) fail('Earn ' + num(S('chatMinEarned')) + ' coins to unlock chat.');
    var last = newest(store.all('Chat').filter(function (c) { return lc(c.username) === lc(u.username); }))[0];
    if (last && now() - num(last.date) < 4000 && str(u.role) !== 'admin') fail('Slow down a little!');
    store.insert('Chat', { id: newId('C'), username: u.username, message: m.slice(0, 200), date: now() });
    return A.chatList();
  };
  A.referrals = function (p) {
    var u = auth(p), earned = {};
    store.all('Transactions').forEach(function (t) { if (str(t.userId) === str(u.id) && str(t.type) === 'referral') { var k = str(t.ref).split('|')[0]; earned[k] = r2((earned[k] || 0) + num(t.amount)); } });
    var list = store.all('Users').filter(function (x) { return lc(x.referrer) === lc(u.username); })
      .map(function (x) { return { username: str(x.username), joined: num(x.joined), level: userLevel(x), earned: earned[str(x.id)] || 0 }; });
    return { list: list, total: r2(list.reduce(function (a, x) { return a + x.earned; }, 0)), percent: num(S('referralPercent')), siteUrl: S('siteUrl') };
  };
  A.updateProfile = function (p) {
    var u = auth(p), patch = {};
    if (p.refCode != null) {
      var code = str(p.refCode).trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(code)) fail('Referral code: 3–20 letters, numbers or underscores.');
      var other = findByRef(code);
      if (other && str(other.id) !== str(u.id)) fail('That referral code is taken.');
      patch.refCode = code;
    }
    if (p.hideLevel != null) patch.hideLevel = (p.hideLevel === true || str(p.hideLevel) === 'true') ? 'true' : 'false';
    store.update('Users', u.id, patch); for (var k in patch) u[k] = patch[k];
    return { user: pub(u) };
  };
  A.updateAccount = function (p) {
    var u = auth(p);
    if (hashPw(str(u.salt), str(p.currentPassword)) !== str(u.passHash)) fail('Your current password is wrong.');
    var patch = {}, email = str(p.email).trim();
    if (email && lc(email) !== lc(u.email)) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Please enter a valid email address.');
      if (findUser(email)) fail('That email is already registered.');
      patch.email = email;
    }
    if (p.newPassword) {
      if (str(p.newPassword).length < 6) fail('New password must be at least 6 characters.');
      patch.salt = env.rand(16); patch.passHash = hashPw(patch.salt, str(p.newPassword));
    }
    store.update('Users', u.id, patch); for (var k in patch) u[k] = patch[k];
    return { user: pub(u) };
  };

  // ===== admin =====
  A.adminStats = function (p) {
    auth(p, true);
    var t = now(), today = dayStart(t), users = store.all('Users'), tx = store.all('Transactions'), wds = store.all('Withdrawals');
    var pend = wds.filter(function (x) { return str(x.status) === 'Pending'; });
    var chart = [];
    for (var i = 13; i >= 0; i--) {
      var d0 = today - i * DAY, d1 = d0 + DAY, c = 0;
      tx.forEach(function (x) { if (str(x.type) === 'offer' && str(x.status) === 'Credited' && num(x.date) >= d0 && num(x.date) < d1) c += num(x.amount); });
      chart.push({ day: d0, coins: r2(c), signups: users.filter(function (u) { return num(u.joined) >= d0 && num(u.joined) < d1; }).length });
    }
    var walls = {}, rev = 0;
    store.all('Postbacks').forEach(function (b) {
      if (num(b.date) >= today && str(b.result).indexOf('OK credited') >= 0 && str(b.result).indexOf('[TEST]') < 0) {
        walls[str(b.wall)] = r2((walls[str(b.wall)] || 0) + num(b.amount)); rev += num(b.revenue);
      }
    });
    function sumT(type) { return r2(tx.filter(function (x) { return str(x.type) === type && num(x.date) >= today; }).reduce(function (a, x) { return a + num(x.amount); }, 0)); }
    return {
      coinsPerDollar: cpd(), members: users.length,
      newToday: users.filter(function (u) { return num(u.joined) >= today; }).length,
      online: users.filter(function (u) { return t - num(u.lastLogin) < 15 * MIN; }).length,
      offerCoinsToday: sumT('offer'), faucetCoinsToday: sumT('faucet'), promoCoinsToday: sumT('promo'), revenueToday: r2(rev),
      pendingCount: pend.length, pendingCoins: r2(pend.reduce(function (a, x) { return a + num(x.coins); }, 0)),
      paidUsd: r2(wds.filter(function (x) { return str(x.status) === 'Paid'; }).reduce(function (a, x) { return a + num(x.usd); }, 0)),
      owedCoins: r2(users.reduce(function (a, u) { return a + num(u.balance); }, 0)),
      flagged: users.filter(function (u) { return str(u.status) !== 'active'; }).length,
      heldCount: store.all('Transactions').filter(function (t) { return str(t.status) === 'Held'; }).length,
      heldCoins: r2(store.all('Transactions').filter(function (t) { return str(t.status) === 'Held'; }).reduce(function (a, t) { return a + num(t.amount); }, 0)),
      openTickets: store.all('Tickets').filter(function (k) { return str(k.status) === 'Open'; }).length,
      chart: chart, walls: walls,
      recent: newest(tx.filter(function (x) { return str(x.type) === 'offer'; })).slice(0, 8).map(function (x) { return { username: str(x.username), description: str(x.description), amount: r2(x.amount), date: num(x.date) }; })
    };
  };
  A.adminUsers = function (p) {
    auth(p, true);
    var q = lc(p.q), st = str(p.status);
    return store.all('Users').filter(function (u) {
      return (!q || lc(u.username).indexOf(q) >= 0 || lc(u.email).indexOf(q) >= 0 || lc(u.id) === q) && (!st || str(u.status) === st || (st === 'admin' && str(u.role) === 'admin'));
    }).map(function (u) { return pub(u, true); }).sort(function (a, b) { return b.joined - a.joined; }).slice(0, 300);
  };
  A.adminUser = function (p) {
    auth(p, true);
    var u = byId('Users', p.userId); if (!u) fail('User not found.');
    var tx = store.all('Transactions').filter(function (t) { return str(t.userId) === str(u.id); });
    function tot(type) { return r2(tx.filter(function (t) { return str(t.type) === type; }).reduce(function (a, t) { return a + num(t.amount); }, 0)); }
    return {
      user: pub(u, true),
      totals: { offer: tot('offer'), faucet: tot('faucet'), promo: tot('promo'), referral: tot('referral'), chargeback: tot('chargeback'), withdrawn: -tot('withdraw') },
      tx: newest(tx).slice(0, 60).map(function (t) { return { type: str(t.type), description: str(t.description), amount: r2(t.amount), status: str(t.status), date: num(t.date) }; }),
      withdrawals: newest(store.all('Withdrawals').filter(function (w) { return str(w.userId) === str(u.id); }), 'requested').map(function (w) { return wdView(w, true); }),
      referrals: store.all('Users').filter(function (x) { return lc(x.referrer) === lc(u.username); }).map(function (x) { return { username: str(x.username), lifetime: r2(x.lifetime), status: str(x.status) }; })
    };
  };
  A.adminUpdateUser = function (p) {
    var a = auth(p, true), u = byId('Users', p.userId);
    if (!u) fail('User not found.');
    var patch = {}, what = [];
    if (p.status != null && str(p.status) !== str(u.status)) {
      if (['active', 'flagged', 'muted', 'banned'].indexOf(str(p.status)) < 0) fail('Bad status.');
      if (str(u.id) === str(a.id)) fail('You can\'t change your own status.');
      patch.status = str(p.status); what.push('status → ' + p.status);
    }
    if (p.role != null && str(p.role) !== str(u.role)) {
      if (['member', 'admin'].indexOf(str(p.role)) < 0) fail('Bad role.');
      if (str(u.id) === str(a.id)) fail('You can\'t change your own role.');
      patch.role = str(p.role); what.push('role → ' + p.role);
    }
    if (p.note != null && str(p.note) !== str(u.note)) { patch.note = str(p.note).slice(0, 500); what.push('note'); }
    if (p.levelOverride != null && str(p.levelOverride) !== str(Math.floor(num(u.levelOverride)) || '')) {
      var lv = Math.floor(num(p.levelOverride));
      if (lv < 0 || lv > 100) fail('Level must be 1–100 (blank = automatic).');
      patch.levelOverride = lv >= 1 ? str(lv) : ''; what.push('level → ' + (lv >= 1 ? lv : 'automatic'));
    }
    if (p.resetFaucet) { patch.lastFaucet = ''; what.push('faucet reset'); }
    store.update('Users', u.id, patch);
    if (num(p.amount)) {
      credit(byId('Users', u.id), 'adjust', str(p.reason) || (num(p.amount) > 0 ? 'Admin credit' : 'Admin deduction'), num(p.amount));
      what.push((num(p.amount) > 0 ? '+' : '') + r2(p.amount) + ' coins (' + (str(p.reason) || 'no reason') + ')');
    }
    if (what.length) log(a.username, 'User ' + u.username, what.join(', '));
    return A.adminUser(p);
  };
  A.adminWithdrawals = function (p) {
    auth(p, true);
    var st = str(p.status);
    return newest(store.all('Withdrawals').filter(function (x) { return !st || str(x.status) === st; }), 'requested').slice(0, 300).map(function (w) { return wdView(w); });
  };
  A.adminSetWithdrawal = function (p) {
    var a = auth(p, true), w = byId('Withdrawals', p.id), st = str(p.status);
    if (!w) fail('Request not found.');
    if (['Paid', 'Denied', 'Pending'].indexOf(st) < 0) fail('Bad status.');
    var old = str(w.status);
    if (old === st && p.note == null) return wdView(w);
    var u = byId('Users', w.userId), coins = r2(w.coins), patch = { status: st, processed: st === 'Pending' ? '' : now() };
    if (old !== st) {
      if (old === 'Denied' && u) { if (r2(u.balance) < coins) fail('Member no longer has enough coins to reopen this.'); store.update('Users', u.id, { balance: r2(num(u.balance) - coins) }); }
      if (st === 'Denied' && u) store.update('Users', u.id, { balance: r2(num(u.balance) + coins) });
      if (st === 'Paid' && !str(p.note)) {
        var card = store.all('GiftCards').filter(function (g) { return str(g.status) === 'Available' && str(g.reward) === str(w.reward) && r2(g.coins) === r2(coins - num(w.fee)); })[0];
        if (card) { store.update('GiftCards', card.id, { status: 'Assigned', assignedTo: str(w.username), date: now() }); patch.note = 'Your code: ' + str(card.code); }
      }
      store.all('Transactions').forEach(function (t) { if (str(t.type) === 'withdraw' && str(t.ref) === str(w.id)) store.update('Transactions', t.id, { status: st === 'Denied' ? 'Refunded' : st }); });
    }
    if (p.note != null && str(p.note)) patch.note = str(p.note).slice(0, 500);
    store.update('Withdrawals', w.id, patch);
    log(a.username, 'Withdrawal ' + st, str(w.username) + ' ' + coins + ' coins ' + str(w.rewardName));
    if (u && old !== st && st !== 'Pending') {
      try { env.sendMail(str(u.email), S('siteName') + ' withdrawal ' + (st === 'Paid' ? 'sent' : 'denied'),
        'Hi ' + u.username + ',\n\nYour ' + str(w.rewardName) + ' withdrawal of ' + coins + ' coins was ' + (st === 'Paid' ? 'sent!' : 'denied and the coins were returned to your balance.') + (patch.note ? '\n\n' + patch.note : '') + '\n\n— ' + S('siteName')); } catch (e) {}
    }
    return wdView(byId('Withdrawals', w.id));
  };
  // rewards & gift cards
  A.adminRewards = function (p) {
    auth(p, true);
    var cards = store.all('GiftCards');
    return { rewards: rewardsSorted(), cards: newest(cards).map(function (g) { return { id: str(g.id), reward: str(g.reward), coins: r2(g.coins), code: str(g.code), status: str(g.status), assignedTo: str(g.assignedTo), date: num(g.date) }; }) };
  };
  A.adminSaveReward = function (p) {
    var a = auth(p, true), r = p.reward || {}, id = lc(r.id).trim();
    if (!/^[a-z0-9_-]{2,24}$/.test(id)) fail('Reward ID: 2–24 lowercase letters/numbers (e.g. ltc).');
    var row = { name: str(r.name).trim(), category: ['crypto', 'giftcard', 'cash'].indexOf(str(r.category)) >= 0 ? str(r.category) : 'giftcard',
      minCoins: str(r2(r.minCoins)), feeCoins: str(r2(r.feeCoins)), denoms: str(r.denoms).replace(/[^0-9,]/g, ''), field: str(r.field).trim(), color: str(r.color).trim() || '#555',
      active: r.active === true || str(r.active) === 'true' ? 'true' : 'false', sort: str(num(r.sort)), logo: str(r.logo).trim(), payCurrency: lc(r.payCurrency).trim() };
    if (!row.name) fail('Give the reward a name.');
    if (byId('Rewards', id)) store.update('Rewards', id, row); else { row.id = id; store.insert('Rewards', row); }
    log(a.username, 'Reward saved', row.name);
    return A.adminRewards(p);
  };
  A.adminDeleteReward = function (p) { var a = auth(p, true), r = byId('Rewards', p.id); if (r) { store.remove('Rewards', r.id); log(a.username, 'Reward deleted', str(r.name)); } return A.adminRewards(p); };
  A.adminAddCards = function (p) {
    var a = auth(p, true), rw = byId('Rewards', p.reward), coins = r2(p.coins);
    if (!rw) fail('Choose a reward.');
    if (!coins) fail('Enter the card value in coins.');
    var codes = str(p.codes).split(/[\r\n]+/).map(function (c) { return c.trim(); }).filter(Boolean);
    if (!codes.length) fail('Paste at least one code (one per line).');
    codes.forEach(function (c) { store.insert('GiftCards', { id: newId('G'), reward: str(rw.id), coins: coins, code: c, status: 'Available', assignedTo: '', date: now() }); });
    log(a.username, 'Gift cards added', codes.length + ' × ' + str(rw.name) + ' ' + coins);
    return A.adminRewards(p);
  };
  A.adminDeleteCard = function (p) { var a = auth(p, true); if (byId('GiftCards', p.id)) { store.remove('GiftCards', p.id); log(a.username, 'Gift card deleted', str(p.id)); } return A.adminRewards(p); };
  // promo codes
  A.adminPromos = function (p) {
    auth(p, true);
    return store.all('PromoCodes').map(function (c) { return { id: str(c.id), coins: num(c.coins), maxUses: num(c.maxUses), uses: num(c.uses), expires: str(c.expires), active: str(c.active) === 'true', note: str(c.note) }; });
  };
  A.adminSavePromo = function (p) {
    var a = auth(p, true), c = p.promo || {}, id = str(c.id).trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(id)) fail('Code: 3–24 letters/numbers.');
    if (!(num(c.coins) > 0)) fail('Coins must be above 0.');
    var ex = byId('PromoCodes', id);
    var row = { coins: str(r2(c.coins)), maxUses: str(Math.max(0, Math.floor(num(c.maxUses)))), expires: str(c.expires).trim(), active: c.active === false || str(c.active) === 'false' ? 'false' : 'true', note: str(c.note).slice(0, 100) };
    if (ex) store.update('PromoCodes', id, row); else { row.id = id; row.uses = '0'; store.insert('PromoCodes', row); }
    log(a.username, 'Promo saved', id + ' ' + row.coins + ' coins');
    return A.adminPromos(p);
  };
  A.adminDeletePromo = function (p) { var a = auth(p, true); if (byId('PromoCodes', p.id)) { store.remove('PromoCodes', p.id); log(a.username, 'Promo deleted', str(p.id)); } return A.adminPromos(p); };
  // leaderboard prizes
  A.adminLeaderboard = function (p) {
    auth(p, true);
    var out = {};
    ['daily', 'weekly', 'monthly'].forEach(function (k) {
      var prev = standings(k, 1, 10), cur = standings(k, 0, 10);
      var paid = store.all('Transactions').some(function (t) { return str(t.type) === 'prize' && str(t.ref) === 'lb:' + k + ':' + prev.start; });
      out[k] = { prizes: cur.prizes, current: cur, previous: prev, previousPaid: paid };
    });
    return out;
  };
  A.adminPayLeaderboard = function (p) {
    var a = auth(p, true), k = str(p.period);
    if (!PERIODS[k]) fail('Bad period.');
    var prev = standings(k, 1), ref = 'lb:' + k + ':' + prev.start;
    if (store.all('Transactions').some(function (t) { return str(t.type) === 'prize' && str(t.ref) === ref; })) fail('Prizes for that period were already paid.');
    var n = 0;
    prev.rows.forEach(function (r) { if (r.prize > 0) { var u = byId('Users', r.userId); if (u) { credit(u, 'prize', 'Leaderboard #' + r.rank + ' (' + k + ')', r.prize, ref); n++; } } });
    if (!n) fail('Nobody to pay for that period.');
    log(a.username, 'Leaderboard paid', k + ' ' + new Date(prev.start).toISOString().slice(0, 10) + ' — ' + n + ' winners');
    return A.adminLeaderboard(p);
  };
  // misc
  A.adminSettings = function (p) { auth(p, true); var have = settings(); return CB_DEFAULT_SETTINGS.map(function (d) { return { key: d[0], value: have[d[0]] !== undefined ? have[d[0]] : d[1], description: d[2] }; }); };
  A.adminSaveSettings = function (p) {
    var a = auth(p, true), vals = p.settings || {}, changed = [];
    CB_DEFAULT_SETTINGS.forEach(function (d) {
      if (vals[d[0]] === undefined || str(vals[d[0]]) === S(d[0])) return;
      var v = str(vals[d[0]]); changed.push(d[0]);
      if (byId('Settings', d[0])) store.update('Settings', d[0], { value: v }); else store.insert('Settings', { id: d[0], value: v, description: d[2] });
    });
    _settings = null;
    if (changed.length) log(a.username, 'Settings saved', changed.join(', '));
    return A.adminSettings(p);
  };
  A.adminPayoutStatus = function (p) {
    auth(p, true);
    var o = { provider: S('payoutProvider'), on: payoutsOn(), sandbox: S('nowSandbox') === 'true',
      keys: { apiKey: !!secret('NOW_API_KEY'), email: !!secret('NOW_EMAIL'), password: !!secret('NOW_PASSWORD'), twofa: !!secret('NOW_2FA_SECRET') }, canHttp: !!env.http, balance: null, error: '' };
    if (p.check && npReady()) {
      /* Step-by-step diagnostics so the admin can see exactly what fails. */
      o.steps = [];
      var step = function (name, fn) { try { var v = fn(); o.steps.push({ name: name, ok: true, info: v || 'OK' }); return true; } catch (e) { o.steps.push({ name: name, ok: false, info: e.message }); if (!o.error) o.error = e.message; return false; } };
      var jwt = '';
      step('API server reachable (GET /status)', function () { return str(npCall('GET', '/status').message || 'OK'); }) &&
      step('API key accepted (GET /balance)', function () { o.balance = npCall('GET', '/balance'); return Object.keys(o.balance || {}).length + ' coin(s) in balance'; });
      step('Email + password login (POST /auth)', function () { jwt = npToken(); if (!jwt) throw new Error('No token returned.'); return 'Logged in'; });
      step('LTC price lookup (GET /estimate)', function () { return '$1 = ' + str(npCall('GET', '/estimate?amount=1&currency_from=usd&currency_to=ltc').estimated_amount) + ' LTC'; });
      step('LTC minimum payout (GET /payout-withdrawal/min-amount/ltc)', function () { return str(npCall('GET', '/payout-withdrawal/min-amount/ltc').result) + ' LTC minimum'; });
      o.steps.push({ name: '2FA secret saved', ok: !!secret('NOW_2FA_SECRET'), info: secret('NOW_2FA_SECRET') ? 'Payouts are verified automatically' : 'Not saved — each payout must be verified in the NOWPayments dashboard' });
    } else if (p.check) o.error = 'Save your API key, email and password below first.';
    return o;
  };
  A.adminSavePayoutKeys = function (p) {
    var a = auth(p, true);
    if (!env.secret) fail('Keys can only be saved on the live (Google Sheets) backend.');
    var map = { apiKey: 'NOW_API_KEY', email: 'NOW_EMAIL', password: 'NOW_PASSWORD', twofa: 'NOW_2FA_SECRET' }, saved = [];
    Object.keys(map).forEach(function (k) { if (p[k] != null && str(p[k]).trim() !== '') { env.secret(map[k], str(p[k]).trim()); saved.push(k); } });
    (p.clear || []).forEach(function (k) { if (map[k]) { env.secret(map[k], ''); saved.push(k + ' cleared'); } });
    env.secret('NOW_JWT', ''); jwtMem = null;
    log(a.username, 'Payout keys updated', saved.join(', ') || 'nothing');
    return A.adminPayoutStatus(p);
  };
  /* Admin "Pay" for a crypto withdrawal: sends it from the NOWPayments balance to the member's wallet. */
  A.adminSendCrypto = function (p) {
    var a = auth(p, true), w = byId('Withdrawals', p.id);
    if (!w) fail('Request not found.');
    if (str(w.status) !== 'Pending') fail('Only Pending withdrawals can be sent (this one is ' + str(w.status) + ').');
    var rw = byId('Rewards', w.reward), cur = rw ? payCur(rw) : '';
    if (!cur) fail('This reward is not a crypto coin. Set "payCurrency" on the reward (e.g. ltc) or mark it paid by hand.');
    if (!adminCanSend()) fail('NOWPayments is not set up. Open Crypto Payouts and save your API key, email and password first.');
    var address = str(w.address).trim();
    if (!address) fail('This request has no wallet address.');
    var demo = S('payoutProvider') === 'demo';
    if (!demo) {
      checkAddress(address, cur);
    }
    var view = { id: str(w.id), usd: num(w.usd), address: address };
    var sent;
    try { sent = sendCrypto(view, cur); }
    catch (e) { log(a.username, 'Crypto send failed', str(w.id) + ' ' + str(w.username) + ': ' + e.message); fail(e.message + (/whitelist|ip/i.test(e.message) ? ' — your server IP is not whitelisted at NOWPayments (see README).' : '')); }
    var patch = { payoutId: sent.payoutId, currency: sent.currency, cryptoAmount: sent.cryptoAmount, address: address,
      note: sent.verifyError ? 'Sending — waiting for 2FA verification.' : 'Sent by admin — transaction hash appears shortly.' };
    setWithdrawStatus(w, 'Processing', patch);
    log(a.username, 'Crypto sent', str(w.username) + ' $' + num(w.usd) + ' ' + cur.toUpperCase() + (sent.cryptoAmount ? ' (' + sent.cryptoAmount + ')' : '') + ' payout ' + sent.payoutId + (sent.verifyError ? ' — ' + sent.verifyError : ''));
    if (demo) syncPayouts(w.userId); else { try { syncPayouts(w.userId); } catch (e) {} }
    var fresh = byId('Withdrawals', w.id);
    return { withdrawal: wdView(fresh), verifyError: sent.verifyError || '' };
  };
  // ---- Giftbit: real gift cards & prepaid Visa/Mastercard from your Giftbit balance ----
  function gbBase() { return S('gbTestbed') === 'false' ? 'https://api.giftbit.com/papi/v1' : 'https://api-testbed.giftbit.com/papi/v1'; }
  function gbCall(method, path, body) {
    if (!env.http) fail('Gift cards need the live Google Apps Script backend.');
    var key = secret('GIFTBIT_API_KEY'); if (!key) fail('Gift cards are not set up yet (no Giftbit API key).');
    var r = env.http({ method: method, url: gbBase() + path, headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' }, body: body ? JSON.stringify(body) : null });
    var j = {}; try { j = JSON.parse(r.body); } catch (e) {}
    if (r.status >= 300) {
      var m = (j.error && (j.error.message || j.error.name)) || j.message || str(r.body).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160);
      var er = new Error('Giftbit ' + method + ' ' + path.split('?')[0] + ' (' + (S('gbTestbed') === 'false' ? 'live' : 'testbed') + ') failed: HTTP ' + r.status + (m ? ' — ' + m : '')); er.status = r.status; throw er;
    }
    return j;
  }
  function gbCached(key, fn) {
    var k = 'gb:' + (S('gbTestbed') === 'false' ? 'L:' : 'T:') + key, c = env.cache ? env.cache(k) : null;
    if (c) { try { return JSON.parse(c); } catch (e) {} }
    var v = fn(); if (env.cache) env.cache(k, JSON.stringify(v), 1800); return v;
  }
  function gbInfo() { return { on: S('gbCatalog') === 'true' && !!secret('GIFTBIT_API_KEY'), minUsd: num(S('gbMinUsd')) || 1, maxUsd: num(S('gbMaxUsd')) || 100, feePct: num(S('gbFeePercent')) }; }
  function gbBrand(code) {
    code = str(code).trim(); if (!/^[A-Za-z0-9_\-]{2,60}$/.test(code)) fail('Unknown gift card.');
    return gbCached('b:' + code, function () {
      var b = gbCall('GET', '/brands/' + encodeURIComponent(code)).brand || {};
      return { code: str(b.brand_code || code), name: str(b.name), image: str(b.image_url), disclaimer: str(b.disclaimer).slice(0, 600), variable: !!b.variable_price,
        min: num(b.min_price_in_cents) / 100, max: num(b.max_price_in_cents) / 100, allowed: (b.allowed_prices_in_cents || []).map(function (c) { return num(c) / 100; }), currency: str(b.fund_currencyisocode || 'USD') };
    });
  }
  /* Catalog for members (USD cards that can be revealed by link). */
  A.giftBrands = function (p) {
    auth(p); var g = gbInfo(); if (!g.on) fail('Gift cards are not available right now.');
    var q = str(p.search).trim().slice(0, 40), off = Math.max(0, Math.floor(num(p.offset)));
    return gbCached('l:' + q.toLowerCase() + ':' + off, function () {
      var r = gbCall('GET', '/brands?currencyisocode=USD&embeddable=true&limit=48&offset=' + off + (q ? '&search=' + encodeURIComponent(q) : ''));
      return { total: num(r.total_count), offset: off, brands: (r.brands || []).map(function (b) { return { code: str(b.brand_code), name: str(b.name), image: str(b.image_url) }; }) };
    });
  };
  A.giftBrand = function (p) {
    auth(p); var g = gbInfo(); if (!g.on) fail('Gift cards are not available right now.');
    var b = gbBrand(p.code), out = { code: b.code, name: b.name, image: b.image, disclaimer: b.disclaimer, feePct: g.feePct, options: [], range: null };
    if (b.variable) { var lo = Math.max(b.min, g.minUsd), hi = Math.min(b.max, g.maxUsd); if (lo <= hi) out.range = { min: lo, max: hi }; }
    else out.options = b.allowed.filter(function (v) { return v >= g.minUsd && v <= g.maxUsd; });
    return out;
  };
  function withdrawGiftbit(u, p) {
    var g = gbInfo(); if (!g.on) fail('Gift cards are not available right now.');
    if (str(u.status) === 'banned') fail('Your account cannot withdraw right now.');
    var b = gbBrand(p.code), v = Math.round(num(p.usd) * 100) / 100;
    if (!(v >= g.minUsd) || v > g.maxUsd) fail('Gift cards from $' + g.minUsd + ' to $' + g.maxUsd + '.');
    var ok = b.variable ? v >= b.min && v <= b.max : b.allowed.some(function (a) { return Math.abs(a - v) < 0.001; });
    if (!ok) fail(b.name + ' is not sold in that amount.');
    var base = r2(v * cpd()), fee = r2(base * g.feePct / 100), coins = r2(base + fee);
    if (coins > r2(u.balance)) fail('You need ' + coins + ' points' + (fee ? ' (including the ' + fee + ' point fee)' : '') + '.');
    var w = { id: newId('W'), userId: u.id, username: u.username, reward: 'giftbit', rewardName: b.name + ' ($' + v.toFixed(2) + ')', coins: coins, usd: v, fee: fee,
      address: str(u.email), status: 'Pending', requested: now(), processed: '', note: '', gbBrand: b.code };
    store.insert('Withdrawals', w);
    store.insert('Transactions', { id: newId('T'), userId: u.id, username: u.username, type: 'withdraw', description: 'Withdraw — ' + w.rewardName, amount: -coins, status: 'Pending', date: now(), ref: w.id });
    var nb = r2(num(u.balance) - coins); store.update('Users', u.id, { balance: nb }); u.balance = nb;
    var instant = false, msg = '';
    if (S('gbAutoSend') === 'true' && v <= num(S('gbAutoMaxUsd')) && userLevel(u) >= num(S('gbAutoLevel'))) {
      try { sendGiftbit(w, 'auto'); instant = true; } catch (e) { msg = 'Sent for manual review.'; log('system', 'Gift card auto-send failed', w.id + ' ' + u.username + ': ' + e.message); }
    }
    return { withdrawal: wdView(byId('Withdrawals', w.id), true), user: pub(u), instant: instant, processing: false, instantMsg: msg };
  }
  function sendGiftbit(w, who) {
    var r = gbCall('POST', '/embedded', { id: str(w.id), brand_code: str(w.gbBrand), price_in_cents: Math.round(num(w.usd) * 100) });
    var link = str(r.gift_link); if (!link) fail('Giftbit did not return a gift link. Check your Giftbit dashboard before retrying.');
    setWithdrawStatus(w, 'Paid', { giftLink: link, payoutId: str(r.campaign && r.campaign.uuid), note: 'Open your gift card link to reveal the code.' });
    log(who, 'Gift card sent', str(w.username) + ' ' + str(w.rewardName));
    var u = byId('Users', w.userId);
    try { if (u) env.sendMail(str(u.email), S('siteName') + ': your ' + str(w.rewardName) + ' gift card', 'Hi ' + u.username + ',\n\nYour gift card is ready. Open this link to reveal your code:\n' + link + '\n\nIt also stays in your Withdrawal History.\n\n— ' + S('siteName')); } catch (e) {}
    return link;
  }
  A.adminGiftbitSend = function (p) {
    var a = auth(p, true), w = byId('Withdrawals', p.id);
    if (!w) fail('Request not found.');
    if (str(w.status) !== 'Pending' || !str(w.gbBrand)) fail('Only Pending gift card requests can be sent.');
    sendGiftbit(w, a.username);
    return { withdrawal: wdView(byId('Withdrawals', w.id)) };
  };
  A.adminGiftbitStatus = function (p) {
    auth(p, true);
    var o = { keySaved: !!secret('GIFTBIT_API_KEY'), testbed: S('gbTestbed') !== 'false', catalog: S('gbCatalog') === 'true', autoSend: S('gbAutoSend') === 'true' };
    if (o.keySaved && env.http) { try { var f = gbCall('GET', '/funds').fundsbycurrency || {}; o.funds = Object.keys(f).map(function (c) { return { currency: c, available: num(f[c].available_in_cents) / 100, pending: num(f[c].pending_in_cents) / 100 }; }); } catch (e) { o.error = e.message; } }
    return o;
  };
  A.adminSaveGiftbitKey = function (p) {
    var a = auth(p, true), k = str(p.key).trim();
    if (p.clear) { env.secret('GIFTBIT_API_KEY', ''); log(a.username, 'Giftbit key cleared', ''); return { saved: false }; }
    if (k.length < 20) fail('That doesn\'t look like a Giftbit API key.');
    env.secret('GIFTBIT_API_KEY', k); log(a.username, 'Giftbit key saved', ''); return { saved: true };
  };

  // ---- Held offers: big offers wait N days (or until an admin releases them) ----
  function releaseHeld(t, who, why) {
    var u = byId('Users', t.userId); if (!u || str(t.status) !== 'Held') return false;
    store.update('Transactions', t.id, { status: 'Credited', date: now(), description: str(t.description) });
    applyCredit(u, 'offer', r2(t.amount), str(t.ref));
    if (who !== 'system') log(who, 'Held offer released', u.username + ' +' + r2(t.amount) + ' — ' + str(t.description) + (why ? ' (' + why + ')' : ''));
    return true;
  }
  function releaseDue(userId) {
    var t0 = now(), n = 0;
    store.all('Transactions').filter(function (t) { return str(t.status) === 'Held' && num(t.releaseAt) && num(t.releaseAt) <= t0 && (!userId || str(t.userId) === str(userId)); }).forEach(function (t) { if (releaseHeld(t, 'system')) n++; });
    return n;
  }
  A.adminHeld = function (p) {
    auth(p, true); releaseDue();
    return newest(store.all('Transactions').filter(function (t) { return str(t.status) === 'Held'; })).map(function (t) {
      var u = byId('Users', t.userId);
      return { id: str(t.id), username: str(t.username), description: str(t.description), amount: r2(t.amount), date: num(t.date), releaseAt: num(t.releaseAt), lifetime: u ? r2(u.lifetime) : 0, status: u ? str(u.status) : '' };
    });
  };
  A.adminHeldAction = function (p) {
    var a = auth(p, true), t = byId('Transactions', p.id);
    if (!t || str(t.status) !== 'Held') fail('That offer is no longer on hold.');
    if (p.op === 'release') { releaseHeld(t, a.username, str(p.note).slice(0, 100)); return { ok: true }; }
    if (p.op === 'reject') { store.update('Transactions', t.id, { status: 'Rejected' }); log(a.username, 'Held offer rejected', str(t.username) + ' ' + r2(t.amount) + ' — ' + str(t.description) + (p.note ? ' (' + str(p.note).slice(0, 100) + ')' : '')); return { ok: true }; }
    fail('Unknown action.');
  };

  // ---- Spin event: every N offer points earned during the event = 1 spin ----
  function setS(k, v) { v = str(v); if (byId('Settings', k)) store.update('Settings', k, { value: v }); else { var d = CB_DEFAULT_SETTINGS.filter(function (x) { return x[0] === k; })[0]; store.insert('Settings', { id: k, value: v, description: d ? d[2] : '' }); } _settings = null; }
  function evPrizes() {
    return str(S('eventPrizes')).split(',').map(function (x) { var a = x.split(':'); return { v: Math.round(num(a[0])), w: Math.max(0, num(a[1])) }; }).filter(function (x) { return x.v > 0 && x.w > 0; });
  }
  function evState(u) {
    var start = num(S('eventStart')), per = Math.max(1, num(S('eventPtsPerSpin'))), key = String(start);
    var earned = store.all('Transactions').filter(function (t) { return str(t.userId) === str(u.id) && str(t.type) === 'offer' && str(t.status) === 'Credited' && num(t.amount) > 0 && num(t.date) >= start; }).reduce(function (a, t) { return a + num(t.amount); }, 0);
    var mine = store.all('EventSpins').filter(function (x) { return str(x.event) === key && str(x.userId) === str(u.id); });
    var bonus = store.all('EventGrants').filter(function (x) { return str(x.event) === key && str(x.userId) === str(u.id); }).reduce(function (a, x) { return a + Math.floor(num(x.spins)); }, 0);
    var total = Math.floor(earned / per) + bonus;
    return { key: key, per: per, earned: r2(earned), bonus: bonus, spinsTotal: total, spinsUsed: mine.length, spinsLeft: Math.max(0, total - mine.length), won: mine.reduce(function (a, x) { return a + num(x.prize); }, 0), toNext: r2(per - (earned % per)) };
  }
  function evOn() { return S('eventOn') === 'true'; }
  A.event = function (p) {
    var o = { on: evOn(), name: S('eventName'), per: Math.max(1, num(S('eventPtsPerSpin'))), prizes: evPrizes().map(function (x) { return x.v; }) };
    var key = String(num(S('eventStart')));
    o.recent = newest(store.all('EventSpins').filter(function (x) { return str(x.event) === key; })).slice(0, 8).map(function (x) { return { username: mask(x.username), prize: num(x.prize), date: num(x.date) }; });
    if (p && p.token) { try { var u = auth(p), st = evState(u); o.me = { spinsLeft: st.spinsLeft, won: st.won, earned: st.earned, toNext: st.toNext, bonus: st.bonus }; } catch (e) {} }
    return o;
  };
  A.eventSpin = function (p) {
    var u = auth(p);
    if (!evOn()) fail('The event is not running right now.');
    if (str(u.status) === 'banned') fail('Your account cannot take part.');
    var st = evState(u); if (st.spinsLeft < 1) fail('No spins left. Earn ' + st.toNext + ' more points from offers for your next spin.');
    var list = evPrizes(); if (!list.length) fail('No prizes are set up.');
    var tot = list.reduce(function (a, x) { return a + x.w; }, 0), r = parseInt(env.rand(8), 16) / 0xffffffff * tot, idx = 0;
    for (var i = 0; i < list.length; i++) { r -= list[i].w; if (r <= 0) { idx = i; break; } idx = i; }
    var prize = list[idx].v, id = newId('E');
    store.insert('EventSpins', { id: id, event: st.key, userId: u.id, username: u.username, prize: prize, date: now() });
    credit(u, 'prize', S('eventName') + ' spin', prize, 'spin:' + id);
    var after = evState(u);
    return { prize: prize, index: idx, spinsLeft: after.spinsLeft, won: after.won, toNext: after.toNext, user: pub(u) };
  };
  A.adminEventGrant = function (p) {
    var a = auth(p, true);
    if (!evOn()) fail('Turn the event on first.');
    var u = findUser(str(p.username).trim()); if (!u) fail('No member called "' + str(p.username) + '".');
    var n = Math.floor(num(p.spins)); if (!n || n > 1000 || n < -1000) fail('Enter a number of spins between 1 and 1000 (use a minus number to take spins back).');
    var key = String(num(S('eventStart')));
    if (n < 0) { var st0 = evState(u); if (st0.spinsLeft + n < 0) fail(u.username + ' only has ' + st0.spinsLeft + ' unused spins.'); }
    store.insert('EventGrants', { id: newId('G'), event: key, userId: u.id, username: u.username, spins: n, admin: a.username, note: str(p.note).slice(0, 120), date: now() });
    log(a.username, 'Event spins ' + (n > 0 ? 'given' : 'removed'), u.username + ' ' + (n > 0 ? '+' : '') + n + (p.note ? ' (' + str(p.note).slice(0, 60) + ')' : ''));
    var st = evState(u);
    return { username: u.username, spinsLeft: st.spinsLeft, bonus: st.bonus };
  };
  A.adminEvent = function (p) {
    var a = auth(p, true);
    if (p.op === 'start' || p.op === 'restart') { setS('eventStart', String(now())); setS('eventOn', 'true'); log(a.username, 'Event ' + (p.op === 'start' ? 'started' : 'restarted'), S('eventName')); }
    else if (p.op === 'resume') { if (!num(S('eventStart'))) setS('eventStart', String(now())); setS('eventOn', 'true'); log(a.username, 'Event resumed', S('eventName')); }
    else if (p.op === 'stop') { setS('eventOn', 'false'); log(a.username, 'Event stopped', S('eventName')); }
    var key = String(num(S('eventStart'))), spins = store.all('EventSpins').filter(function (x) { return str(x.event) === key; });
    return { on: evOn(), name: S('eventName'), per: S('eventPtsPerSpin'), prizes: S('eventPrizes'), start: num(S('eventStart')), spins: spins.length, given: spins.reduce(function (s2, x) { return s2 + num(x.prize); }, 0),
      players: Object.keys(spins.reduce(function (m, x) { m[x.userId] = 1; return m; }, {})).length,
      grants: newest(store.all('EventGrants').filter(function (x) { return str(x.event) === key; })).slice(0, 15).map(function (x) { return { username: str(x.username), spins: num(x.spins), admin: str(x.admin), note: str(x.note), date: num(x.date) }; }), recent: newest(spins).slice(0, 15).map(function (x) { return { username: str(x.username), prize: num(x.prize), date: num(x.date) }; }) };
  };

  /* ---- Payouts sent from the ADMIN'S BROWSER ----
     NOWPayments only accepts payouts from whitelisted IPs, and Google Apps Script has no fixed IP.
     So the server prepares everything (address check, price, login token) and the admin's browser,
     whose IP is whitelisted, sends the payout itself. The server then records the result. */
  function npBase() { return S('nowSandbox') === 'true' ? 'https://api-sandbox.nowpayments.io/v1' : 'https://api.nowpayments.io/v1'; }
  A.adminPreparePayout = function (p) {
    auth(p, true);
    var w = byId('Withdrawals', p.id);
    if (!w) fail('Request not found.');
    if (str(w.status) !== 'Pending') fail('Only Pending withdrawals can be sent (this one is ' + str(w.status) + ').');
    var rw = byId('Rewards', w.reward), cur = rw ? payCur(rw) : '';
    if (!cur) fail('This reward is not a crypto coin. Set "payCurrency" on the reward (e.g. ltc) or use Mark paid.');
    if (!npReady()) fail('NOWPayments is not set up. Open Crypto Payouts and save your API key, email and password first.');
    var address = str(w.address).trim(); if (!address) fail('This request has no wallet address.');
    checkAddress(address, cur);
    var est = npCall('GET', '/estimate?amount=' + encodeURIComponent(num(w.usd)) + '&currency_from=usd&currency_to=' + encodeURIComponent(cur));
    var amt = Math.floor(num(est.estimated_amount) * 1e6) / 1e6;
    if (!(amt > 0)) fail('Could not price ' + cur.toUpperCase() + '.');
    return { base: npBase(), apiKey: secret('NOW_API_KEY'), jwt: npToken(), address: address, currency: cur, amount: amt, usd: num(w.usd), username: str(w.username) };
  };
  A.adminRecordPayout = function (p) {
    var a = auth(p, true), w = byId('Withdrawals', p.id);
    if (!w) fail('Request not found.');
    var pid = str(p.payoutId).trim();
    if (pid && str(w.status) === 'Pending') {
      setWithdrawStatus(w, 'Processing', { payoutId: pid, currency: str(p.currency), cryptoAmount: str(p.cryptoAmount), note: 'Sent by admin — transaction hash appears shortly.' });
      log(a.username, 'Crypto sent', str(w.username) + ' $' + num(w.usd) + ' ' + str(p.currency).toUpperCase() + ' ' + str(p.cryptoAmount) + ' payout ' + pid);
      w = byId('Withdrawals', w.id);
    }
    if (p.status) applyPayoutStatus(w, p.status, p.hash);
    var code = p.wantCode && secret('NOW_2FA_SECRET') && env.totp ? env.totp(secret('NOW_2FA_SECRET')) : '';
    return { withdrawal: wdView(byId('Withdrawals', w.id)), code: code };
  };
  A.adminPayoutAuth = function (p) {
    auth(p, true);
    if (!npReady()) fail('NOWPayments is not set up.');
    var list = store.all('Withdrawals').filter(function (w) { return str(w.status) === 'Processing' && str(w.payoutId) && str(w.payoutId).indexOf('DEMO-') !== 0; }).map(function (w) { return { id: str(w.id), payoutId: str(w.payoutId) }; });
    return { base: npBase(), apiKey: secret('NOW_API_KEY'), jwt: list.length || p.force ? npToken() : '', list: list };
  };
  A.adminSyncPayouts = function (p) { var a = auth(p, true), n = syncPayouts(); log(a.username, 'Payouts synced', n + ' updated'); return { updated: n }; };
  A.adminLogs = function (p) { auth(p, true); return newest(store.all('AdminLogs')).slice(0, 300).map(function (l) { return { date: num(l.date), admin: str(l.admin), action: str(l.action), details: str(l.details) }; }); };
  A.adminPostbacks = function (p) {
    auth(p, true);
    return newest(store.all('Postbacks')).filter(function (l) { return !p.wall || str(l.wall) === str(p.wall); }).slice(0, 300).map(function (l) {
      return { date: num(l.date), wall: str(l.wall), txid: str(l.txid), username: str(l.username), amount: str(l.amount), revenue: str(l.revenue), status: str(l.status), params: str(l.params), result: str(l.result) };
    });
  };
  A.adminDeleteChat = function (p) { var a = auth(p, true); var c = byId('Chat', p.id); if (c) { store.remove('Chat', c.id); log(a.username, 'Chat deleted', str(c.username) + ': ' + str(c.message).slice(0, 60)); } return A.chatList(); };
  A.adminTickets = function (p) { auth(p, true); return newest(store.all('Tickets')).map(function (k) { return { id: str(k.id), name: str(k.name), email: str(k.email), subject: str(k.subject), message: str(k.message), status: str(k.status), date: num(k.date) }; }); };
  A.adminSetTicket = function (p) { var a = auth(p, true); if (byId('Tickets', p.id)) { store.update('Tickets', p.id, { status: str(p.status) === 'Closed' ? 'Closed' : 'Open' }); log(a.username, 'Ticket ' + str(p.status), str(p.id)); } return A.adminTickets(p); };

  // ================= OFFERWALLS & POSTBACKS =================
  var WALL_FIELDS = ['name', 'category', 'description', 'badge', 'color', 'logo', 'wallUrl', 'embed', 'active', 'postbackParams', 'paramUser', 'paramTx', 'paramAmount', 'amountMultiplier',
    'paramPayout', 'paramStatus', 'reversalValues', 'pendingValues', 'paramOffer', 'hashParam', 'hashAlgo', 'hashTemplate', 'secret', 'successResponse', 'sort'];
  var HASH_ALGOS = ['none', 'md5', 'sha1', 'sha256', 'sha512', 'hmac-sha1', 'hmac-sha256', 'hmac-sha512'];
  function list(s) { return str(s).split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }
  function fillTpl(t, p, secret) { return str(t).replace(/\{([A-Za-z0-9_]+)\}/g, function (m, k) { return k === 'secret' ? secret : (p[k] != null ? str(p[k]) : ''); }); }
  function signWall(w, p) { return lc(env.digest(lc(w.hashAlgo), fillTpl(w.hashTemplate, p, str(w.secret)), str(w.secret))); }
  function wallsSorted() { return store.all('Offerwalls').slice().sort(function (a, b) { return num(a.sort) - num(b.sort); }); }

  A.offerwalls = function (p) {
    var u = auth(p);
    return wallsSorted().filter(function (w) { return str(w.wallUrl); }).map(function (w) {
      var on = str(w.active) === 'true', url = str(w.wallUrl).replace(/\{user_id\}/g, encodeURIComponent(str(u.id))).replace(/\{username\}/g, encodeURIComponent(str(u.username)));
      return { id: str(w.id), name: str(w.name), category: str(w.category) || 'offers', description: str(w.description), badge: str(w.badge), color: str(w.color) || '#1667b8', logo: str(w.logo), disabled: !on, embed: str(w.embed) === 'true', url: on ? url : '' };
    });
  };

  function wallPostback(w, p, info) {
    if (str(w.active) !== 'true') fail('offerwall is not active');
    if (!str(w.postbackKey) || str(p.key) !== str(w.postbackKey)) fail('bad key');
    if (lc(w.hashAlgo || 'none') !== 'none') {
      var got = lc(p[str(w.hashParam) || 'hash']);
      if (!got || got !== signWall(w, p)) fail('bad hash');
    }
    var u = findUser(p[str(w.paramUser) || 'user']);
    if (!u) fail('unknown user');
    info.username = str(u.username);
    var txid = info.txid;
    if (!txid) fail('missing transaction id');
    var mult = str(w.amountMultiplier) === '' ? 1 : num(w.amountMultiplier);
    var amt = r2(num(p[str(w.paramAmount) || 'amt']) * mult);
    if (w.paramPayout) info.revenue = num(p[str(w.paramPayout)]);
    var raw = w.paramStatus ? lc(p[str(w.paramStatus)]) : '';
    var kind = raw && list(w.pendingValues).indexOf(raw) >= 0 ? 'pending' : ((raw && list(w.reversalValues).indexOf(raw) >= 0) || amt < 0 ? 'reversal' : 'credit');
    info.kind = kind; info.amount = amt;
    if (store.all('Postbacks').some(function (b) { return str(b.wall) === str(w.id) && str(b.txid) === txid && str(b.status) === kind && str(b.result).indexOf('OK') === 0; })) return 'OK duplicate ignored';
    var ref = 'wall:' + w.id + ':' + txid, offer = w.paramOffer ? str(p[str(w.paramOffer)]) : '';
    var desc = (str(w.name) + (offer ? ': ' + offer : ': offer')).slice(0, 140);
    if (kind === 'pending') return 'OK pending (credited when approved)';
    if (kind === 'credit') {
      if (amt <= 0) fail('amount must be above 0');
      if (str(u.status) === 'banned') fail('user is banned');
      var hold = num(S('holdOverPts'));
      if (hold > 0 && amt > hold) {
        var rel = now() + Math.max(0, num(S('holdDays'))) * DAY;
        store.insert('Transactions', { id: newId('T'), userId: u.id, username: u.username, type: 'offer', description: desc, amount: amt, status: 'Held', date: now(), ref: ref, releaseAt: rel });
        return 'OK held ' + amt + ' (over ' + hold + ' pts, releases in ' + num(S('holdDays')) + ' days)';
      }
      credit(u, 'offer', desc, amt, ref);
      return 'OK credited ' + amt;
    }
    var heldT = store.all('Transactions').filter(function (t) { return str(t.ref) === ref && str(t.type) === 'offer' && str(t.status) === 'Held'; })[0];
    if (heldT) { store.update('Transactions', heldT.id, { status: 'Reversed' }); info.amount = -num(heldT.amount); return 'OK reversed held offer ' + num(heldT.amount); }
    var orig = store.all('Transactions').filter(function (t) { return str(t.ref) === ref && str(t.type) === 'offer' && str(t.status) === 'Credited'; })[0];
    var back = orig ? Math.abs(num(orig.amount)) : Math.abs(amt);
    if (!back) fail('nothing to reverse');
    credit(u, 'chargeback', 'Chargeback — ' + desc, -back, ref + ':rev');
    if (orig) store.update('Transactions', orig.id, { status: 'Reversed' });
    store.all('Transactions').filter(function (t) { return str(t.type) === 'referral' && str(t.ref) === str(u.id) + '|' + ref && str(t.status) === 'Credited'; }).forEach(function (t) {
      var r = byId('Users', t.userId);
      if (r) credit(r, 'chargeback', 'Referral chargeback — ' + u.username, -Math.abs(num(t.amount)), '');
      store.update('Transactions', t.id, { status: 'Reversed' });
    });
    info.amount = -back;
    return 'OK reversed ' + back;
  }

  /* Offer-network postback (GET). Returns the text body to send back to the network. */
  A.postback = function (p) {
    try { releaseDue(); } catch (e) {}
    var w = p.wall ? byId('Offerwalls', p.wall) : null, result;
    var info = { txid: w ? str(p[str(w.paramTx) || 'tx']) : '', username: '', amount: '', revenue: '', kind: '' };
    try {
      if (!w) fail('unknown offerwall "' + str(p.wall) + '"');
      result = wallPostback(w, p, info);
    } catch (e) { result = 'ERROR ' + e.message; }
    var safe = Object.keys(p).filter(function (k) { return ['secret', 'action', 'key', 'token', '_test'].indexOf(k) < 0; }).map(function (k) { return k + '=' + str(p[k]); }).join('&');
    store.insert('Postbacks', { id: newId('B'), date: now(), wall: w ? str(w.id) : str(p.wall), txid: info.txid, username: info.username, amount: info.amount, revenue: info.revenue, status: info.kind, result: (p._test ? '[TEST] ' : '') + result, params: safe.slice(0, 1000) });
    return result.indexOf('OK') === 0 ? (str(w.successResponse) || '1') : result;
  };

  function wallAdminView(w) {
    var o = { id: str(w.id), postbackKey: str(w.postbackKey) };
    WALL_FIELDS.forEach(function (k) { o[k] = str(w[k]); });
    var pbs = store.all('Postbacks').filter(function (b) { return str(b.wall) === str(w.id); });
    o.postbacks = pbs.length;
    o.errors = pbs.filter(function (b) { return str(b.result).indexOf('ERROR') >= 0; }).length;
    o.earned = r2(pbs.filter(function (b) { return str(b.result).indexOf('OK credited') >= 0 && str(b.result).indexOf('[TEST]') < 0; }).reduce(function (a, b) { return a + num(b.amount); }, 0));
    return o;
  }
  A.adminWalls = function (p) { auth(p, true); return { walls: wallsSorted().map(wallAdminView), postbackBaseUrl: S('postbackBaseUrl'), algos: HASH_ALGOS }; };
  A.adminSaveWall = function (p) {
    var a = auth(p, true), w = p.wall || {}, id = lc(w.id).trim();
    if (!/^[a-z0-9_-]{2,30}$/.test(id)) fail('Wall ID must be 2–30 lowercase letters, numbers, - or _ (e.g. timewall).');
    var row = {};
    WALL_FIELDS.forEach(function (k) { row[k] = w[k] === undefined ? '' : str(w[k]).trim(); });
    row.active = row.active === 'true' || w.active === true ? 'true' : 'false';
    row.embed = row.embed === 'true' || w.embed === true ? 'true' : 'false';
    if (!row.name) fail('Give the offerwall a name.');
    row.hashAlgo = lc(row.hashAlgo || 'none');
    if (HASH_ALGOS.indexOf(row.hashAlgo) < 0) fail('Unknown hash type.');
    if (row.hashAlgo !== 'none' && (!row.secret || !row.hashTemplate)) fail('A hash check needs the secret key and the hash formula.');
    if (row.active === 'true' && !row.wallUrl) fail('Paste the offerwall link before activating it.');
    if (row.wallUrl && row.wallUrl.indexOf('{user_id}') < 0 && row.wallUrl.indexOf('{username}') < 0) fail('The offerwall link must contain {user_id} (or {username}).');
    var existing = byId('Offerwalls', id);
    if (p.isNew && existing) fail('An offerwall with ID "' + id + '" already exists.');
    if (existing) { if (p.newKey) row.postbackKey = env.rand(24); store.update('Offerwalls', id, row); }
    else { row.id = id; row.postbackKey = env.rand(24); store.insert('Offerwalls', row); }
    log(a.username, 'Offerwall ' + (existing ? 'edited' : 'added'), row.name);
    return A.adminWalls(p);
  };
  A.adminDeleteWall = function (p) { var a = auth(p, true), w = byId('Offerwalls', p.id); if (w) { store.remove('Offerwalls', w.id); log(a.username, 'Offerwall deleted', str(w.name)); } return A.adminWalls(p); };
  function buildTest(w, u, amount, status, txid) {
    var q = { action: 'postback', wall: str(w.id), key: str(w.postbackKey), _test: '1' };
    q[str(w.paramUser) || 'user'] = str(u.id);
    q[str(w.paramTx) || 'tx'] = txid;
    q[str(w.paramAmount) || 'amt'] = str(amount);
    if (w.paramPayout) q[str(w.paramPayout)] = str(usd(amount));
    if (w.paramOffer) q[str(w.paramOffer)] = 'Test offer';
    if (w.paramStatus) q[str(w.paramStatus)] = status;
    if (lc(w.hashAlgo || 'none') !== 'none') q[str(w.hashParam) || 'hash'] = signWall(w, q);
    return q;
  }
  A.adminTestPostback = function (p) {
    auth(p, true);
    var w = byId('Offerwalls', p.id);
    if (!w) fail('Offerwall not found.');
    if (str(w.active) !== 'true') fail('Activate the offerwall first.');
    var u = findUser(p.username);
    if (!u) fail('No member named "' + str(p.username) + '".');
    var rev = !!p.reverse, status = rev ? (list(w.reversalValues)[0] || '') : (p.status || 'credit');
    if (rev && !status && num(p.amount) > 0) p.amount = -num(p.amount);
    var txid = str(p.txid) || ('TEST' + now().toString(36).toUpperCase());
    var q = buildTest(w, u, p.amount || '100', status, txid);
    return { response: A.postback(q), txid: txid, sent: Object.keys(q).filter(function (k) { return k !== '_test'; }).map(function (k) { return k + '=' + str(q[k]); }).join('&') };
  };
  /* Lets the bundled demo wall fire a real signed postback through the "demo" offerwall (only when demoMode = true). */
  A.demoWallComplete = function (p) {
    var u = auth(p), w = byId('Offerwalls', 'demo');
    if (!w || str(w.active) !== 'true' || S('demoMode') !== 'true') fail('The demo offerwall is turned off.');
    var amt = Math.min(Math.max(r2(p.amount), 1), 5000);
    var body = A.postback(buildTest(w, u, amt, 'credit', 'DEMO-' + str(p.task) + '-' + now().toString(36)));
    return { response: body, user: pub(byId('Users', u.id)) };
  };

  return {
    handle: function (action, params) {
      if (!Object.prototype.hasOwnProperty.call(A, action)) fail('Unknown action: ' + action);
      return A[action](params || {});
    },
    actions: A,
    syncPayouts: function () { return syncPayouts(); }
  };
}

/* Creates the starting rows. demo=true also adds sample members, earnings, payouts and chat. */
function CB_Seed(store, env, opts) {
  opts = opts || {};
  var t = env.now(), DAY = 86400000;
  function has(table) { return store.all(table).length > 0; }
  if (!has('Settings')) CB_DEFAULT_SETTINGS.forEach(function (d) { store.insert('Settings', { id: d[0], value: opts.demo && ({ demoMode: 'true', adminPin: '123456', payoutProvider: 'demo', instantMinAgeDays: '0' })[d[0]] || d[1], description: d[2] }); });
  if (!has('Rewards')) {
    [ // id, name, category, minCoins, feeCoins, denoms, field, color
      ['ltc', 'Litecoin (LTC)', 'crypto', 250, 0, '', 'LTC wallet address', '#5b7fa8'],
      ['sol', 'Solana (SOL)', 'crypto', 250, 0, '', 'SOL wallet address', '#7b3fb8'],
      ['doge', 'Dogecoin (DOGE)', 'crypto', 500, 0, '', 'DOGE wallet address', '#c2a633'],
      ['btc', 'Bitcoin (BTC)', 'crypto', 2000, 100, '', 'BTC wallet address', '#e8901a'],
      ['paypal', 'PayPal Cash', 'cash', 5000, 0, '', 'PayPal email', '#1667b8'],
      ['amazon', 'Amazon Gift Card', 'giftcard', 5000, 0, '5000,10000,25000', '', '#333333'],
      ['steam', 'Steam Gift Card', 'giftcard', 20000, 0, '20000,50000', '', '#1b2838'],
      ['roblox', 'Roblox Gift Card', 'giftcard', 10000, 0, '10000,25000', '', '#c0261b'],
      ['visa', 'Prepaid Visa', 'giftcard', 10000, 500, '10000,25000', 'Email for delivery', '#0f4f93']
    ].forEach(function (r, i) { store.insert('Rewards', { id: r[0], name: r[1], category: r[2], minCoins: r[3], feeCoins: r[4], denoms: r[5], field: r[6], color: r[7], active: 'true', sort: i + 1 }); });
  }
  if (!has('PromoCodes')) store.insert('PromoCodes', { id: 'WELCOME', coins: 50, maxUses: 0, uses: 0, expires: '', active: 'true', note: 'New member code' });
  if (!has('Offerwalls')) {
    ['timewall', 'lootably', 'adgate'].forEach(function (k) {
      var r = { id: k, active: 'false', wallUrl: '', secret: '', postbackKey: env.rand(24) };
      Object.keys(CB_WALL_PRESETS[k]).forEach(function (f) { if (f !== 'help') r[f] = CB_WALL_PRESETS[k][f]; });
      store.insert('Offerwalls', r);
    });
    if (opts.demo) {
      store.insert('Offerwalls', { id: 'demo', name: 'Demo Wall', category: 'tasks', badge: 'TEST', color: '#c0261b', embed: 'true', sort: '0', active: 'true',
        description: 'Pretend offerwall that fires real signed postbacks.', wallUrl: 'demo-wall.html?uid={user_id}', postbackKey: env.rand(24),
        postbackParams: 'user={user}&tx={tx}&amt={amt}&status={status}&hash={hash}', paramUser: 'user', paramTx: 'tx', paramAmount: 'amt', amountMultiplier: '1',
        paramPayout: '', paramStatus: 'status', reversalValues: 'chargeback', pendingValues: '', paramOffer: '', hashParam: 'hash', hashAlgo: 'sha256',
        hashTemplate: '{user}{tx}{amt}{secret}', secret: env.rand(16), successResponse: '1' });
    }
  }
  if (!has('Users') && opts.adminPassword) {
    var r0 = CB_Core(store, env).handle('register', { username: 'admin', email: opts.adminEmail || 'admin@example.com', password: opts.adminPassword });
    store.update('Users', r0.user.id, { role: 'admin' });
    store.remove('Sessions', r0.token);
  }
  if (opts.demo && store.all('Users').length <= 1) {
    var c = CB_Core(store, env);
    ['cashking88', 'jenny_b', 'xXgamerXx', 'moneymom2', 'n00bslayer'].forEach(function (n, i) {
      var r = c.handle('register', { username: n, email: n + '@example.com', password: 'demo123', ref: i === 1 || i === 4 ? 'cashking88' : '' });
      store.remove('Sessions', r.token);
    });
    var users = store.all('Users');
    function u(n) { return users.filter(function (x) { return x.username === n; })[0]; }
    var walls = ['TimeWall: Rate 5 images', 'Lootably: Coin Master lvl 30', 'AdGate Media: Shopping survey', 'TimeWall: Visit site 30s', 'Lootably: Install & open app'];
    [['cashking88', 7], ['jenny_b', 5], ['xXgamerXx', 4], ['moneymom2', 6], ['n00bslayer', 2]].forEach(function (x, i) {
      var uu = u(x[0]);
      for (var k = 0; k < x[1]; k++) {
        var amt = [35, 420, 1250, 8, 900, 260, 3100][(k + i) % 7], when = t - ((k * 5 + i) % 30) * 3600000 - k * 60000;
        store.insert('Transactions', { id: 'TD' + i + k, userId: uu.id, username: uu.username, type: 'offer', description: walls[(k + i) % walls.length], amount: amt, status: 'Credited', date: when, ref: 'seed' });
        store.update('Users', uu.id, { balance: Math.round((Number(uu.balance) + amt) * 100) / 100, lifetime: Math.round((Number(uu.lifetime) + amt) * 100) / 100 });
      }
    });
    store.update('Users', u('cashking88').id, { lifetime: 18760 });
    [['cashking88', 'ltc', 'Litecoin (LTC)', 1000, 2], ['jenny_b', 'amazon', 'Amazon Gift Card', 5000, 3], ['xXgamerXx', 'steam', 'Steam Gift Card', 10000, 4], ['moneymom2', 'paypal', 'PayPal Cash', 5000, 5]].forEach(function (x, i) {
      var uu = u(x[0]);
      store.insert('Withdrawals', { id: 'WD' + i, userId: uu.id, username: uu.username, reward: x[1], rewardName: x[2], coins: x[3], usd: x[3] / 1000, fee: 0, address: x[0] + '@example.com', status: 'Paid', requested: t - x[4] * DAY - 3600000, processed: t - x[4] * DAY, note: '' });
    });
    store.insert('Withdrawals', { id: 'WD9', userId: u('moneymom2').id, username: 'moneymom2', reward: 'sol', rewardName: 'Solana (SOL)', coins: 1500, usd: 1.5, fee: 0, address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', status: 'Pending', requested: t - 7200000, processed: '', note: '' });
    [['jenny_b', 'just cashed out LTC, came in 10 min :)'], ['xXgamerXx', 'timewall is paying good today'], ['n00bslayer', 'how do i use promo codes?'], ['moneymom2', 'Earn tab → promo box. WELCOME works'], ['admin', 'Weekly leaderboard prizes doubled this week!']].forEach(function (s, i) {
      store.insert('Chat', { id: 'C90' + i, username: s[0], message: s[1], date: t - (5 - i) * 400000 });
    });
    store.insert('Tickets', { id: 'K900', name: 'Sam', email: 'sam@example.com', subject: 'Offer not credited', message: 'Finished the Coin Master offer yesterday but no coins yet.', status: 'Open', date: t - 5 * 3600000 });
    store.insert('GiftCards', { id: 'G900', reward: 'amazon', coins: 5000, code: 'DEMO-AMZN-1234', status: 'Available', assignedTo: '', date: t });
  }
}


/* ============================================================
 *  Google Sheets glue
 * ============================================================ */
function getSpreadsheet_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

var ENV_ = {
  now: function () { return Date.now(); },
  hash: function (s) {
    return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
      .map(function (b) { var h = ((b + 256) % 256).toString(16); return h.length < 2 ? '0' + h : h; }).join('');
  },
  digest: function (algo, text, key) {
    var U = Utilities, b, A = U.DigestAlgorithm, M = U.MacAlgorithm, C = U.Charset.UTF_8;
    var plain = { md5: A.MD5, sha1: A.SHA_1, sha256: A.SHA_256, sha512: A.SHA_512 };
    var mac = { 'hmac-md5': M.HMAC_MD5, 'hmac-sha1': M.HMAC_SHA_1, 'hmac-sha256': M.HMAC_SHA_256, 'hmac-sha512': M.HMAC_SHA_512 };
    if (plain[algo]) b = U.computeDigest(plain[algo], text, C);
    else if (mac[algo]) b = U.computeHmacSignature(mac[algo], text, key || '', C);
    else throw new Error('Unknown hash type ' + algo);
    return b.map(function (x) { var h = ((x + 256) % 256).toString(16); return h.length < 2 ? '0' + h : h; }).join('');
  },
  rand: function (n) { var s = ''; while (s.length < n) s += Utilities.getUuid().replace(/-/g, ''); return s.slice(0, n); },
  sendMail: function (to, subject, body) { if (to) MailApp.sendEmail(to, subject, body); },
  /* Outgoing HTTPS request (used for NOWPayments instant crypto payouts). */
  http: function (req) {
    var o = { method: (req.method || 'get').toLowerCase(), headers: req.headers || {}, muteHttpExceptions: true, followRedirects: true };
    if (req.body != null) { o.payload = req.body; o.contentType = 'application/json'; }
    var r = UrlFetchApp.fetch(req.url, o);
    return { status: r.getResponseCode(), body: r.getContentText() };
  },
  /* Short-term cache (gift card catalog) so members don't wait on the gift card provider for every page. */
  cache: function (k, v, secs) {
    var C = CacheService.getScriptCache(); k = String(k).slice(0, 240);
    if (v === undefined) return C.get(k);
    try { C.put(k, String(v), secs || 1800); } catch (e) {}
    return null;
  },
  /* Secret values (API keys) live in Script Properties, never in the spreadsheet. */
  secret: function (k, v) {
    var P = PropertiesService.getScriptProperties();
    if (v === undefined) return P.getProperty(k) || '';
    if (v === null || v === '') P.deleteProperty(k); else P.setProperty(k, String(v));
    return '';
  },
  /* 6-digit TOTP code (RFC 6238, SHA-1, 30 s) from a base32 2FA secret — same as Google Authenticator. */
  totp: function (secret) {
    var alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', bits = '', bytes = [];
    String(secret).toUpperCase().replace(/[^A-Z2-7]/g, '').split('').forEach(function (c) { var v = alpha.indexOf(c); bits += ('00000' + v.toString(2)).slice(-5); });
    for (var i = 0; i + 8 <= bits.length; i += 8) { var b = parseInt(bits.substr(i, 8), 2); bytes.push(b > 127 ? b - 256 : b); }
    var counter = Math.floor(Date.now() / 30000), msg = [];
    for (var j = 7; j >= 0; j--) { var x = counter % 256; msg[j] = x > 127 ? x - 256 : x; counter = Math.floor(counter / 256); }
    var h = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, msg, bytes).map(function (x) { return (x + 256) % 256; });
    var o2 = h[19] & 15, code = ((h[o2] & 127) << 24) | (h[o2 + 1] << 16) | (h[o2 + 2] << 8) | h[o2 + 3];
    return ('000000' + (code % 1000000)).slice(-6);
  }
};

/** Table store backed by sheets. Every value is written as plain text so Sheets never reformats it. */
function SheetStore_(ss) { this.ss = ss; this.cache = {}; }
SheetStore_.prototype.sheet_ = function (t) {
  var sh = this.ss.getSheetByName(t);
  if (!sh) throw new Error('Sheet "' + t + '" is missing. Run setupSheets() in the Apps Script editor.');
  return sh;
};
SheetStore_.prototype.all = function (t) {
  if (this.cache[t]) return this.cache[t].rows;
  var sh = this.sheet_(t), last = sh.getLastRow(), cols = Math.max(sh.getLastColumn(), 1);
  var header = sh.getRange(1, 1, 1, cols).getValues()[0].map(String);
  var rows = [];
  if (last > 1) {
    sh.getRange(2, 1, last - 1, cols).getValues().forEach(function (v, i) {
      if (v[0] === '' || v[0] === null) return;
      var o = { _row: i + 2 };
      header.forEach(function (h, j) { if (h) o[h] = v[j] instanceof Date ? v[j].getTime() : v[j]; });
      rows.push(o);
    });
  }
  this.cache[t] = { header: header, rows: rows };
  return rows;
};
SheetStore_.prototype.rowValues_ = function (t, o) {
  return this.cache[t].header.map(function (h) { var v = o[h]; return v === null || v === undefined ? '' : String(v); });
};
SheetStore_.prototype.insert = function (t, r) {
  this.all(t);
  var sh = this.sheet_(t), n = sh.getLastRow() + 1, vals = this.rowValues_(t, r);
  sh.getRange(n, 1, 1, vals.length).setNumberFormat('@').setValues([vals]);
  var o = { _row: n }; for (var k in r) o[k] = r[k];
  this.cache[t].rows.push(o);
  return o;
};
SheetStore_.prototype.update = function (t, id, p) {
  var rows = this.all(t);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id) === String(id)) {
      for (var k in p) rows[i][k] = p[k];
      var vals = this.rowValues_(t, rows[i]);
      this.sheet_(t).getRange(rows[i]._row, 1, 1, vals.length).setNumberFormat('@').setValues([vals]);
      return;
    }
  }
};
SheetStore_.prototype.remove = function (t, id) {
  var rows = this.all(t);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id) === String(id)) { this.sheet_(t).deleteRow(rows[i]._row); delete this.cache[t]; return; }
  }
};

/* ============================================================
 *  Web app endpoints
 * ============================================================ */
// Read-only actions run without the lock so page loads, chat and polling never block postbacks or signups.
var READ_ONLY_ = { publicStats: 1, chatList: 1, leaderboard: 1, me: 1, offerwalls: 1, transactions: 1, rewards: 1, myWithdrawals: 1, referrals: 1,
  myOffers: 1, notifications: 1, poll: 1, dailyGoal: 1, event: 1, giftBrands: 1, giftBrand: 1, adminGiftbitStatus: 1, adminPayoutStatus: 1, adminStats: 1, adminUsers: 1, adminUser: 1, adminWithdrawals: 1, adminRewards: 1, adminPromos: 1, adminLeaderboard: 1,
  adminSettings: 1, adminLogs: 1, adminPostbacks: 1, adminWalls: 1, adminTickets: 1 };

function run_(p) {
  var action = String(p.action || ''), lock = null;
  if (!READ_ONLY_[action]) {
    lock = LockService.getScriptLock();
    if (!lock.tryLock(28000)) return { ok: false, error: 'Server is busy. Please try again in a few seconds.' }; // waits up to 28s first
  }
  try {
    var core = CB_Core(new SheetStore_(getSpreadsheet_()), ENV_);
    return { ok: true, data: core.handle(action, p) };
  } catch (err) {
    return { ok: false, error: err.userMsg ? err.message : 'Server error: ' + err.message };
  } finally {
    if (lock) { SpreadsheetApp.flush(); lock.releaseLock(); }
  }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** The website sends every request here as a JSON POST. */
function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: 'Bad request' }); }
  if (p.action === 'postback') return json_({ ok: false, error: 'Use GET for postbacks' });
  return json_(run_(p));
}

/** GET is used for offer-network postbacks, and as a simple "is it running?" check. */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'postback') {
    var r = run_(p);
    return ContentService.createTextOutput(r.ok ? String(r.data) : 'ERROR ' + r.error).setMimeType(ContentService.MimeType.TEXT);
  }
  return json_({ ok: true, data: 'CashBlitz (compact) API is running. Point js/config.js API_URL at this URL.' });
}

/* ============================================================
 *  Setup & maintenance (run from the editor or the CashBlitz menu)
 * ============================================================ */
function setupSheets() {
  var ss = getSpreadsheet_();
  Object.keys(CB_SCHEMA).forEach(function (name) {
    var cols = CB_SCHEMA[name];
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var lastCol = sh.getLastColumn();
    var have = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
    if (!have.join('')) {
      sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    } else {
      cols.forEach(function (c) { if (have.indexOf(c) < 0) { have.push(c); sh.getRange(1, have.length).setValue(c); } });
    }
    var width = sh.getLastColumn();
    sh.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#1667b8').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), width).setNumberFormat('@');
  });
  var first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);

  var store = new SheetStore_(ss);
  var hadUsers = store.all('Users').length > 0;
  var pw = ENV_.rand(10);
  var email = '';
  try { email = Session.getEffectiveUser().getEmail(); } catch (e) {}
  CB_Seed(store, ENV_, { adminPassword: pw, adminEmail: email || 'admin@example.com' });

  var msg = hadUsers
    ? 'CashBlitz sheets checked and updated. Existing data was kept.'
    : 'CashBlitz is set up!\n\nAdmin login:\n  username: admin\n  password: ' + pw + '\n\nWrite this down, then change it in Account Settings after logging in.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

/** Gives the "admin" account a new random password (shown in a popup / the log). */
function resetAdminPassword() {
  var store = new SheetStore_(getSpreadsheet_());
  var admin = store.all('Users').filter(function (u) { return String(u.username).toLowerCase() === 'admin'; })[0];
  if (!admin) throw new Error('No user named "admin". Run setupSheets() first.');
  var pw = ENV_.rand(10), salt = ENV_.rand(16);
  store.update('Users', admin.id, { salt: salt, passHash: 'h_' + ENV_.hash(salt + ':' + pw), role: 'admin', status: 'active' });
  var msg = 'New admin password: ' + pw;
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
}

/** Deletes expired login sessions. Optional: add a daily time-driven trigger for it. */
function cleanSessions() {
  var store = new SheetStore_(getSpreadsheet_()), now = Date.now(), n = 0;
  store.all('Sessions').slice().forEach(function (s) { if (Number(s.expires) < now) { store.remove('Sessions', s.id); store.all('Sessions'); n++; } });
  Logger.log('Removed ' + n + ' expired sessions');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('CashBlitz')
    .addItem('Set up / repair sheets', 'setupSheets')
    .addItem('Reset admin password', 'resetAdminPassword')
    .addItem('Clean expired sessions', 'cleanSessions')
    .addItem('Turn on payout auto-sync (every 5 min)', 'installPayoutSync')
    .addToUi();
}


/* ---------- Instant crypto payouts: background sync of transaction hashes ---------- */
function syncPayoutsJob() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try { CB_Core(new SheetStore_(getSpreadsheet_()), ENV_).syncPayouts(); }
  finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
function installPayoutSync() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'syncPayoutsJob') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncPayoutsJob').timeBased().everyMinutes(5).create();
  try { SpreadsheetApp.getUi().alert('Payout auto-sync is on: every 5 minutes the script fetches transaction hashes from NOWPayments.'); } catch (e) {}
}
