'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Button, Msg, Panel, cx, formData } from '@/components/ui';
import { api } from '@/lib/client';

const HELP = {
  earning: ['Earning Points', [
    ['How do I earn?', 'Pick an offer wall (Surveys, Tasks, Videos, Games or Offers) and complete offers — each shows how many points it pays. You can also claim the hourly faucet, vote in the daily poll, finish the Daily Goal, redeem promo codes, win contests and refer friends.'],
    ['Why are my points on hold?', 'Any single offer worth more than 4,000 points is held for up to 30 days to protect against fraud, then added to your balance automatically. Want it sooner? Open a support ticket with proof of completion (a screenshot of the offer or the confirmation email) and we can release it right away. You can see held offers in My Account → On hold.'],
    ['Why didn\'t my offer credit?', 'Most offers credit within minutes, some take up to 24 hours. Follow every step, use a new account for app offers, and turn off ad-blockers and VPNs. Still missing? See Contacting Offer Walls.'],
    ['Why don\'t I get surveys?', 'Surveys depend on your country, age and profile answers. Answer profile questions honestly — screening out is normal, so try several survey walls.']]],
  withdrawing: ['Cashing Out', [
    ['How do I cash out?', 'Go to the Rewards Shop, pick a method, choose an amount and press Request Withdrawal. The points (plus any fee) leave your balance straight away.'],
    ['How long does it take?', 'Gift cards are usually delivered instantly. PayPal and crypto are usually sent within 24 hours.'],
    ['Why was my withdrawal denied?', 'Usually because of multiple accounts, VPN/proxy use or reversed offers. Denied points go back to your balance unless fraud was found.']]],
  offerwalls: ['Contacting Offer Walls', [['How do I contact an offer wall?', 'Open the offer wall and use its Support / Missing Reward button. Send your User ID (shown in My Account) and proof such as a screenshot. Only the offer wall can see your completion.']]],
  support: ['Contact Support', []],
  terms: ['Terms of Service', [['Terms', 'TEMPLATE — replace [BRACKETED] text before launch. You must be 16+. One account per person, household and device. VPNs, proxies, bots and fake information lead to a ban and loss of points. Points have no cash value until redeemed; we may change rates, rewards and minimums. Reversed offers (chargebacks) are removed from your balance. We may review, hold or deny withdrawals if we suspect fraud. Contact: [YOUR EMAIL] · [YOUR COMPANY].']]],
  privacy: ['Privacy Policy', [['Privacy', 'We store your username, email, a salted hash of your password, your earnings and payout details to run your account and pay you. Offer walls receive your user ID, never your email. We never sell your data. Email [YOUR EMAIL] to export or delete it.']]]
};

export default function Help({ params }) {
  const { topic: parts } = use(params);
  let topic = (parts && parts[0]) || 'earning'; if (topic === 'faq') topic = 'earning'; if (!HELP[topic]) topic = 'earning';
  const [qi, setQi] = useState(0);
  const t = HELP[topic], q = t[1][qi] || t[1][0];
  return (
    <div className="grid gap-4 md:grid-cols-[210px_1fr]">
      <nav className="no-scrollbar flex gap-1 overflow-x-auto md:flex-col md:self-start md:rounded-2xl md:border md:border-line md:bg-ink-800 md:p-2">
        {Object.keys(HELP).map((k) => <Link key={k} href={'/help/' + k} className={cx('flex-none rounded-lg px-3 py-2 text-[13.5px] font-semibold', k === topic ? 'bg-brand !text-white' : '!text-soft hover:bg-white/5')}>{HELP[k][0]}</Link>)}
      </nav>
      <Panel title={t[0]}>
        {topic === 'support' ? <Support /> : (
          <>
            {t[1].length > 1 && <div className="mb-4 flex flex-wrap gap-1.5">{t[1].map((x, i) => <button key={i} type="button" onClick={() => setQi(i)} className={cx('rounded-full border px-3 py-1.5 text-[13px]', i === qi ? 'border-brand-2 bg-brand text-white' : 'border-line text-soft hover:text-white')}>{x[0]}</button>)}</div>}
            <p className="leading-relaxed">{q[1]}</p>
          </>
        )}
      </Panel>
    </div>
  );
}

function Support() {
  const { user } = useApp();
  const [m, setM] = useState(null), [busy, setBusy] = useState(false);
  async function send(e) {
    e.preventDefault(); const f = e.currentTarget; setBusy(true); setM(null);
    try { await api('contact', formData(f)); f.message.value = ''; setM({ k: 'ok', t: 'Sent! We usually reply within 24 hours by email.' }); } catch (x) { setM({ k: 'err', t: x.message }); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={send} className="flex flex-col gap-3">
      <p className="text-[13.5px] text-muted">Missing offer points? Contact the offer wall first. For anything else (including proof for held offers), write to us:</p>
      <div className="grid gap-3 sm:grid-cols-2"><input name="name" placeholder="Your name" required defaultValue={user ? user.username : ''} /><input type="email" name="email" placeholder="Email" required defaultValue={user ? user.email : ''} /></div>
      <select name="subject"><option>Missing points</option><option>Held offer proof</option><option>Withdrawal question</option><option>Account / login</option><option>Report a user</option><option>Other</option></select>
      <textarea name="message" rows={5} placeholder="How can we help?" required />
      <div><Button kind="green" type="submit" busy={busy}>Send Message</Button></div>
      {m && <Msg kind={m.k} text={m.t} />}
    </form>
  );
}
