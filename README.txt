=====================================================================
 CashBlitz.com — COMPACT edition (2011-style "get paid to" site)
 Coins, offerwalls, faucet, promo codes, leaderboards, live chat,
 crypto + gift card rewards, and a one-page admin panel.
=====================================================================

FILES
-----
 index.html        The whole member site (one page; compact centered box on a dark page):
                     Header: logo, Balance, Online, Login/Register (or avatar, bell, logout)
                     Nav: Home, Surveys, Offerwalls, Play Games, Contests, Shop, Cash Out, Forum
                     Left: Earn Coins, Daily Check-in, Offerwalls, Promo Codes, Refer Friends,
                           Withdraw Rewards, Help & Support
                     Top strip: live earnings (member, offerwall, coins)
                     Right: Chat / Rules / Support tabs, Recent Payouts
                     Bottom: live payout ticker.  Phones: bottom icon bar, columns stack.
                   Profile: referral program box, custom referral code, hide-level
                     switch, level bar, tabs Withdrawals / Completed / Held / Chargebacks
                   Help: Earning, Withdrawing, Website Issues, Contacting Offerwalls,
                     Contacting Support (form), Terms, Privacy
                   Routes: #home #earn #surveys #games #apps #quests #offerwalls #wall/ID
                           #checkin #promo #refer #contests #shop #cashout #account #help #proof #forum
                   Offerwall categories: surveys -> Paid Surveys, games -> Play Games,
                     offers/videos -> Mobile App Tasks, tasks -> Fast Quests
 admin.html        Admin login (username + password + optional PIN), then the panel:
                     Dashboard, Members, Withdrawals, Offerwalls, Postback Log, Promo Codes,
                     Rewards & Stock, Contests, Chat, Support Tickets, Settings, Admin Logs
 images/           All artwork is original (drawn for this project): logo, card icons,
                   payout icons (letters only, no brand logos).
 js/config.js      API_URL + SITE_NAME
 js/core.js        All site logic (same code runs inside Code.gs)
 js/api.js  js/ui.js  js/site.js  js/admin.js
 apps-script/Code.gs   Google Apps Script backend
 api/postback.js / postback.php   Postback relays

 ADMIN PIN: Settings -> adminPin. Blank = no PIN field needed. Set one after updating
 (in the Sheet's Settings tab, or Admin -> Settings). Admin sessions last 1 day
 and are separate from member logins.

 UPDATING AN EXISTING SITE: paste the new Code.gs, run "setupSheets" once
 (adds new columns/sheets, keeps your data), then Deploy > Manage deployments >
 Edit > New version. Upload the site files.


1) TRY IT NOW (demo mode)
-------------------------
 Open index.html (or run  python -m http.server  in this folder and open
 http://localhost:8000). With API_URL empty, data is saved in your browser.
   Member: cashking88 / demo123        Admin: admin / admin123 / PIN 123456
 Footer link "Reset demo data" wipes everything.
 Try: Earn > Demo Wall > complete a task (real signed postback), Faucet,
 promo code WELCOME, Rewards > Amazon 5,000 (instant code from stock).


2) HOW THE MONEY WORKS
----------------------
 * Everything is in COINS. Settings > coinsPerDollar (default 1000 = $1).
 * Set each offer network's currency so the reward macro = COINS to credit.
   (If a network pays in its own points, use "Coins multiplier".)
 * Levels: every levelCoins lifetime coins = +1 level. Each level adds
   faucetLevelBonus % to the faucet.
 * Referrals earn referralPercent % of their referrals' offer coins.
 * Leaderboards count offerwall coins only. Prizes: lbDaily / lbWeekly /
   lbMonthly in Settings. When a period ends: Admin > Leaderboard > Pay prizes
   (each period can only be paid once).
 * Withdrawals: coins leave the balance when requested.
     Pay  = you sent it (crypto / PayPal by hand). Add the TX hash as a note.
     Deny = coins go back to the member.  Members get an email either way.
   Gift cards: paste codes in Admin > Rewards & Stock (reward + coin value).
   With autoGiftCards = true, a matching request is paid INSTANTLY with a
   stock code (only for members whose status is "active").
 * Rewards (LTC, SOL, DOGE, BTC, PayPal, Amazon, Steam, Roblox, Visa) are
   editable: min coins, fee, fixed amounts, what to ask the member for.
 * User statuses: active / flagged (watch list) / muted (no chat) / banned.


3) GO LIVE WITH GOOGLE SHEETS
-----------------------------
 a. New Google Sheet > Extensions > Apps Script. Paste apps-script/Code.gs. Save.
 b. Run "setupSheets". Allow access. The ADMIN PASSWORD appears in a popup
    (and in Executions/Logs). Write it down.
 c. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
    Copy the Web app URL (ends with /exec).
 d. js/config.js:  API_URL: 'https://script.google.com/macros/s/..../exec'
 e. Upload the folder (Vercel: drag the folder in, Framework = Other, no build;
    cPanel/Netlify/GitHub Pages also work).
 f. Log in as admin > Settings: set siteUrl, set demoMode = false, change the
    announcement. Then Account: change the admin password.
 Editing Code.gs later: Deploy > Manage deployments > Edit > New version.
 Moving from the old CashBlitz sheet? Use a NEW spreadsheet — the tables
 changed (coins instead of dollars).


4) OFFERWALLS (TimeWall, Lootably, AdGate, any other)
-----------------------------------------------------
 Admin > Offerwalls. TimeWall / Lootably / AdGate are pre-loaded (off).
 Pick "Custom / other" + Add for any other network.
  1. Publisher sign-up at the network, create a placement for your site.
  2. Paste the wall link with {user_id} where the user ID goes.
  3. Currency = coins (or set the multiplier). Paste the secret key.
  4. Tick Active, Save, copy the Postback URL into the network.
  5. "Test credit" / "Test chargeback", then the network's own test button.
     Results: Postback Log.
 Each postback is checked by a per-wall key + optional hash
 (md5/sha1/sha256/sha512/hmac), transaction IDs are never paid twice,
 chargebacks take the coins back (and the referrer's cut), "pending"
 statuses are logged only. Put the network's revenue macro in "Revenue ($)
 param" to see revenue on the Overview.

 Apps Script answers with a redirect and can't see caller IPs. If a network
 marks postbacks as failed, or you want IP whitelisting, use a relay:
   Vercel: set env vars APPS_SCRIPT_URL (and optional ALLOWED_IPS JSON),
     redeploy, then Settings > postbackBaseUrl = https://YOUR-SITE.vercel.app/api/postback
   PHP host: edit postback.php (paste the Apps Script URL), upload it,
     postbackBaseUrl = https://YOURSITE.com/postback.php
 Re-copy every wall's Postback URL after changing postbackBaseUrl.


5) GOOD TO KNOW
---------------
 * Passwords: salted SHA-256. Logins: 30-day tokens.
 * Apps Script quotas: ~100 emails/day on free Gmail; fine for small/medium
   traffic. For a big site, port js/core.js to a real server + database.
 * There is no captcha on the faucet (it needs a server-side key). Keep the
   faucet small, or add one before you get bot traffic.
 * help.html Terms/Privacy are templates: replace [BRACKETED] text and have
   them checked for your country. Reward sites can have tax/KYC duties.
 * Brand names in the default rewards (Amazon, Steam, Roblox, PayPal, Visa)
   are just text labels — no logos are included. Only offer what you can
   actually buy and deliver.

INSTANT CRYPTO CASHOUTS (NOWPayments)
-------------------------------------
 Members at level 5+ (Settings -> instantCryptoLevel) who cash out a crypto
 reward get paid automatically from your NOWPayments balance. Their Cash Out
 page shows "Sending..." and then the blockchain transaction hash (linked to a
 block explorer). Everyone else, new accounts (instantMinAgeDays), flagged
 users and amounts above the limits go to manual review as before.
 Admins can set any member's level in Members -> click user -> Level
 (blank = automatic from lifetime earnings).

 Setup:
  1. NOWPayments: verify your account, top up the coins you pay out, create an
     API key, turn on 2FA with an authenticator app (copy the text secret).
  2. Ask NOWPayments support to allow API payouts without IP whitelisting
     (Google Apps Script has no fixed IP).
  3. Paste the new Code.gs, run setupSheets, Deploy -> New version. Approve the
     new permissions (external requests + triggers).
  4. Admin -> Crypto Payouts: paste API key, account email, password and 2FA
     secret (stored in Script Properties, not in the Sheet). Test connection.
  5. Settings: payoutProvider = nowpayments. Adjust instantCryptoLevel,
     instantCryptoMaxUsd, instantCryptoDailyUsd, instantCryptoDailyTotalUsd.
     nowSandbox = true uses the NOWPayments test server.
  6. Sheet menu: CashBlitz -> Turn on payout auto-sync (fetches hashes every 5 min).
 payoutProvider = demo sends nothing and makes fake hashes (for testing).
