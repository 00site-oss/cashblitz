=====================================================================
 CashBlitz.com — COMPACT edition (2011-style "get paid to" site)
 Coins, offerwalls, faucet, promo codes, leaderboards, live chat,
 crypto + gift card rewards, and a one-page admin panel.
=====================================================================

FILES
-----
 index.html        The whole member site (2009 dark/gold layout, one page):
                   Guests: #home portal — sign-up box, "Make money from home" banner,
                     How It Works, Offer Wall Partners, Live Payout Proofs,
                     Top Earners Hall of Fame, Payment Processors.
                   Members: #dashboard — balance / points / pending / lifetime cashout,
                     Request Withdrawal, Daily Goal progress (bonus after N tasks),
                     Top Daily Surveys, Featured Offer Walls, Live Member Shoutbox.
                   Sidebar: Earn Money (Daily Surveys, Offer Walls, Paid-To-Click,
                     Watch Videos, Daily Bonus & Faucet, Promo Codes), Referrals
                     (Link & Banners, My Referrals), Cashout / Withdraw, Contests,
                     My Account, Forum & Chat.   Nav: Home, Earn Cash, Offer Walls,
                     Surveys, Payout Proofs, Forums, Support.  Phones: bottom bar.
                   Offer wall categories: surveys -> Daily Surveys, tasks -> Paid-To-Click,
                     videos -> Watch Videos, offers -> Offers & Apps, games -> Games.
                   Daily Goal: Settings -> dailyGoalTasks / dailyGoalCoins.
 admin.html        Admin login (username + password + optional PIN) and admin panel
 images/           Original artwork: gold coin logo, laptop banner, avatars, icons
 js/config.js      API_URL + SITE_NAME
 js/core.js        All site logic (same code runs inside Code.gs)
 js/api.js  js/ui.js  js/site.js  js/admin.js
 apps-script/Code.gs   Google Apps Script backend
 api/postback.js / postback.php   Postback relays

 UPDATING: paste the new Code.gs, run "setupSheets" once (adds new columns,
 keeps your data), then Deploy > Manage deployments > Edit > New version.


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

HELD OFFERS (big offers wait)
----------------------------
 Any single offer worth MORE than 4,000 points (setting holdOverPts) is held for 30 days
 (holdDays) instead of going straight to the balance. Admin > Held offers: "Release now" when the
 member shows proof (e.g. in a support ticket), or "Reject". Otherwise it is released automatically
 after 30 days (checked on every postback/withdrawal and by the 5-minute sync).
 If the offer wall sends a chargeback for a held offer, it is simply cancelled.

SPIN EVENT (gold "Event" button)
-------------------------------
 Admin > Spin Event > Turn event ON. A gold Event button appears in the menu for everyone.
 Every 1,000 offer points (setting eventPtsPerSpin) a member earns AFTER the event started = 1 spin.
 Prizes are points, set as points:weight (e.g. 1:30,10:25,...,5000:0.2). The admin page shows the
 average prize per spin so you can see what it costs. Spins are decided on the server.
 Admin can give free spins to a member (or take unused ones back) on the Spin Event page.
 Turn event OFF hides it; "Start a NEW event" resets everyone's spins.

GIFT CARDS FROM GIFTBIT (Visa, Mastercard, 1,500+ brands, from $1)
-----------------------------------------------------------------
 1. Sign up free on the Giftbit Testbed: https://testbedapp.giftbit.com/register/registerGiver
    (free test balance). Account > API keys > copy the key.
 2. Admin > Gift Cards (Giftbit): paste the key, Save. Your balance shows there.
 3. Members see the whole catalog on Cashout (search, $1 minimum by default), pick a card and
    amount. The request appears in Admin > Withdrawals > Pending with "Send card".
    Settings there: auto-send small cards (amount + member level limits), min/max, fee %.
 4. The member gets a link (email + Withdrawal History) to reveal the code.
 5. Going live: production account at https://app.giftbit.com/register/registerGiver
    (business check), add funds, paste the LIVE key, set Server = Live.
 Your own codes in Rewards & Stock are used again if you set "Gift cards on Cashout" to Off.

ADMIN "PAY" FOR CRYPTO (NOWPayments)
-----------------------------------
 When a member requests LTC (or BTC, DOGE, SOL...) it waits in Admin > Withdrawals > Pending.
 Press "Pay LTC": the site sends the coins from your NOWPayments balance to the member's
 wallet, the row moves to Processing, and the transaction hash appears automatically
 (press "Sync crypto payouts", or turn on auto-sync from the CashBlitz menu in the Sheet).
 "Mark paid" = you sent it yourself. Works even when payoutProvider is "off"
 (off only switches off AUTOMATIC instant payouts for level 5+ members).

 Setup, once:
  1. NOWPayments account > Settings > API keys: create an API key.
  2. Turn on 2FA (Google Authenticator) and copy the secret text code shown with the QR.
  3. Admin > Crypto Payouts: save API key, NOWPayments login email, password, 2FA secret.
  4. Top up your NOWPayments custody balance in the coins you pay out (e.g. LTC).
  5. IP WHITELIST: "Pay LTC" is sent from YOUR BROWSER (the admin panel), not from Google,
     because Google Apps Script changes IP on every request. Admin > Crypto Payouts shows
     this device's IP — add it in NOWPayments > Settings > Whitelist IPs. If you change
     network (phone data, other Wi-Fi), the Pay popup tells you the new IP to add.
     Automatic instant payouts for level 5+ members come from Google, so those only work
     if NOWPayments disables IP whitelisting (email partners@nowpayments.io).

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
