'use client';
import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { ARROW } from '@/components/member';
import { Button, LinkButton } from '@/components/ui';
import { fmt } from '@/lib/client';

const WAYS = [
  ['ic-survey.svg', 'from-[#3f8fd6] to-[#2a64a8]', 'Surveys & offers', 'Share your opinion and try new products.', 'Complete offers', '/offerwalls'],
  ['ic-apps.svg', 'from-[#43a047] to-[#2e7d32]', 'Apps & mobile tasks', 'Install apps and reach simple goals.', 'Download apps', '/earn?c=offers'],
  ['ic-games.svg', 'from-[#f08a3c] to-[#d0581d]', 'Games & videos', 'Play games and watch short videos.', 'Play games', '/earn?c=games']
];
const PAYS = [['pay-paypal.svg', 'PayPal', 'Cash payouts'], ['pay-btc.svg', 'Bitcoin', 'Crypto'], ['pay-ltc.svg', 'Litecoin', 'Fast & low fees'], ['pay-sol.svg', 'Solana', 'Crypto'], ['gift-box.svg', 'Gift cards', 'Visa, Amazon & more']];

export default function Home() {
  const { user, stats, openAuth } = useApp();
  const go = (h) => (user ? h : '#');
  const guard = (e) => { if (!user) { e.preventDefault(); openAuth('join'); } };
  return (
    <div className="flex flex-col gap-7">
      <section className="grid items-center gap-6 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#1f4a77] to-[#132e4d] p-5 md:grid-cols-[1.2fr_1fr] md:p-8">
        <div>
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-500/40 bg-green-500/10 px-3 py-1 text-[12.5px] font-semibold text-green-200"><i className="live-dot h-2 w-2 rounded-full bg-green-500" />Paying members daily since 2010</span>
          <h1 className="text-[30px] font-extrabold leading-tight text-white md:text-[40px]">Get paid for<br /><em className="bg-gradient-to-r from-[#7fd6ff] to-[#4f9be0] bg-clip-text not-italic text-transparent">surveys, apps &amp; games</em></h1>
          <p className="mt-3 max-w-[460px] text-[15px] text-muted">Earn points for simple online tasks and cash out to PayPal, crypto or gift cards — from just $1.</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {user ? <><LinkButton href="/earn" size="lg">Start earning</LinkButton><LinkButton href="/cashout" kind="ghost" size="lg">Cash out</LinkButton></>
              : <><Button kind="green" size="lg" onClick={() => openAuth('join')}>Join free</Button><Button kind="ghost" size="lg" onClick={() => openAuth('login')}>Log in</Button></>}
          </div>
          <div className="mt-6 grid max-w-[420px] grid-cols-3 gap-3">
            {[[stats ? fmt.short(stats.paidUsd) : '—', 'paid out'], [stats ? fmt.c(stats.members) : '—', 'members'], [stats ? fmt.c(stats.online) : '—', 'online now']].map(([v, l]) => (
              <div key={l} className="rounded-xl border border-line bg-black/15 px-3 py-2"><b className="block text-lg text-white">{v}</b><span className="text-[12px] text-muted">{l}</span></div>
            ))}
          </div>
        </div>
        <img src="/images/hero-laptop.svg" alt="" className="mx-auto hidden w-full max-w-[380px] md:block" />
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[19px] font-bold text-white">Ways to earn</h2><Link href={go('/earn')} onClick={guard} className="text-sm">See all</Link></div>
        <div className="grid gap-3 sm:grid-cols-3">
          {WAYS.map(([ic, tone, t, d, cta, h]) => (
            <Link key={t} href={go(h)} onClick={guard} className="group flex flex-col gap-1.5 rounded-2xl border border-line bg-ink-800 p-4 !text-soft transition hover:-translate-y-0.5 hover:border-line-strong">
              <span className={`mb-1 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-b ${tone}`}><img src={'/images/' + ic} alt="" className="h-7 w-7" /></span>
              <b className="text-[15px] text-white">{t}</b><p className="text-[13px] text-muted">{d}</p>
              <em className="mt-auto flex items-center gap-1 pt-1 text-[13px] font-bold not-italic text-sky group-hover:text-white">{cta} {ARROW}</em>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[19px] font-bold text-white">Cash out your way</h2><Link href={go('/cashout')} onClick={guard} className="text-sm">Rewards shop</Link></div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {PAYS.map(([ic, n, s]) => (
            <Link key={n} href={go('/cashout')} onClick={guard} className="flex items-center gap-3 rounded-xl border border-line bg-ink-800 p-3 !text-soft hover:border-line-strong">
              <img src={'/images/' + ic} alt="" className="h-8 w-8 rounded-md" /><span><b className="block text-[13.5px] text-white">{n}</b><small className="text-[12px] text-muted">{s}</small></span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
