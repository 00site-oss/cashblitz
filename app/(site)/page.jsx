'use client';
import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { Button, Icon, LinkButton } from '@/components/ui';
import { avatar, fmt, payIcon } from '@/lib/client';

const PAYS = [['pay-paypal.svg', 'PayPal'], ['pay-btc.svg', 'Bitcoin'], ['pay-ltc.svg', 'Litecoin'], ['pay-sol.svg', 'Solana'], ['pay-doge.svg', 'Dogecoin'], ['pay-amazon.svg', 'Amazon'], ['pay-visa.svg', 'Visa'], ['pay-steam.svg', 'Steam'], ['pay-roblox.svg', 'Roblox']];
const STEPS = [
  ['user', 'Join free', 'Sign up in 10 seconds — no card, no catch.'],
  ['coins', 'Complete tasks', 'Surveys, apps, games, videos and clicks pay points.'],
  ['wallet', 'Cash out', 'PayPal, crypto or gift cards from just $1.']
];

export default function Home() {
  const { user, stats, openAuth } = useApp();
  const pays = (stats && stats.withdrawals) || [];
  const big = stats && stats.paidUsd >= 100;
  const cta = user
    ? <><LinkButton href="/earn" size="lg" className="px-7">Start earning</LinkButton><LinkButton href="/cashout" kind="ghost" size="lg">Cash out</LinkButton></>
    : <><Button kind="green" size="lg" className="px-7" onClick={() => openAuth('join')}>Join free — it takes 10s</Button><Button kind="ghost" size="lg" onClick={() => openAuth('login')}>Log in</Button></>;
  return (
    <div className="flex flex-col gap-10 md:gap-14">
      {/* hero */}
      <section className="relative -mx-3 -mt-4 overflow-hidden px-5 pb-8 pt-10 md:-mx-5 md:-mt-5 md:rounded-t-xl md:px-10 md:pb-12 md:pt-14">
        <div className="grid-bg pointer-events-none absolute inset-0" />
        <div className="blob-a pointer-events-none absolute -left-24 -top-24 h-[340px] w-[340px] rounded-full bg-[#2f8ae0]/35 blur-[90px]" />
        <div className="blob-b pointer-events-none absolute -bottom-32 right-0 h-[320px] w-[320px] rounded-full bg-[#ffc83d]/20 blur-[100px]" />
        <div className="relative grid items-center gap-10 md:grid-cols-[1.15fr_1fr]">
          <div className="rise">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-500/40 bg-green-500/10 px-3 py-1 text-[12.5px] font-semibold text-green-200"><i className="live-dot h-2 w-2 rounded-full bg-green-500" />{stats && stats.online ? stats.online + ' online now' : 'Paying members daily'}</span>
            <h1 className="text-[38px] font-black leading-[1.05] tracking-tight text-white md:text-[56px]">
              Turn spare time<br />into <span className="bg-gradient-to-r from-[#ffe08a] via-[#ffc83d] to-[#ff9d2e] bg-clip-text text-transparent drop-shadow-[0_0_30px_rgb(255_200_61/.35)]">real cash.</span>
            </h1>
            <p className="mt-4 max-w-[440px] text-[16px] leading-relaxed text-soft">Play games, try apps and answer surveys. Cash out to PayPal, crypto or gift cards — <b className="text-white">from just $1</b>.</p>
            <div className="mt-6 flex flex-wrap gap-3">{cta}</div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
              <span className="flex items-center gap-1.5"><Icon name="check" className="h-4 w-4 text-money" />Free forever</span>
              <span className="flex items-center gap-1.5"><Icon name="check" className="h-4 w-4 text-money" />Fast crypto payouts</span>
              {big && <span className="flex items-center gap-1.5"><Icon name="check" className="h-4 w-4 text-money" />{fmt.short(stats.paidUsd)} paid out</span>}
            </div>
          </div>

          {/* live card */}
          <div className="rise relative mx-auto w-full max-w-[380px]" style={{ animationDelay: '.15s' }}>
            <div className="absolute -inset-1 rounded-[22px] bg-gradient-to-br from-[#4f9be0]/60 via-transparent to-[#ffc83d]/50 blur-md" />
            <div className="relative rounded-[20px] border border-white/10 bg-[#141416]/90 p-4 shadow-2xl backdrop-blur">
              <div className="mb-3 flex items-center justify-between"><b className="flex items-center gap-2 text-[14px] text-white"><i className="live-dot h-2 w-2 rounded-full bg-green-500" />Live payouts</b><span className="text-[11.5px] text-muted">updated every minute</span></div>
              {pays.length ? pays.slice(0, 5).map((w, i) => (
                <div key={i} className="rise flex items-center gap-3 border-b border-white/5 py-2.5 last:border-0" style={{ animationDelay: 0.25 + i * 0.08 + 's' }}>
                  <img src={avatar(w.username)} alt="" className="h-9 w-9 rounded-full" />
                  <div className="min-w-0 flex-1"><b className="block truncate text-[14px] text-white">{w.username}</b><span className="flex items-center gap-1.5 text-[12px] text-muted"><img src={payIcon(w.rewardName)} alt="" className="h-3.5 w-3.5 rounded" />{w.rewardName}</span></div>
                  <b className="rounded-full bg-green-500/15 px-2.5 py-1 text-[13px] text-money">+${Number(w.usd).toFixed(2)}</b>
                </div>
              )) : (
                <div className="flex flex-col items-center gap-2 py-8 text-center"><img src="/images/gift-box.svg" alt="" className="h-12 w-12" /><b className="text-white">Be the first payout today</b><span className="text-[13px] text-muted">Cash out from just $1.</span></div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* how it works */}
      <section>
        <h2 className="mb-5 text-center text-[24px] font-extrabold text-white">How it works</h2>
        <div className="relative grid gap-4 md:grid-cols-3">
          <div className="pointer-events-none absolute left-[16%] right-[16%] top-[34px] hidden h-px bg-gradient-to-r from-transparent via-[#4f9be0]/60 to-transparent md:block" />
          {STEPS.map(([ic, t, d], i) => (
            <div key={t} className="relative flex flex-col items-center text-center">
              <span className="relative mb-3 flex h-[68px] w-[68px] items-center justify-center rounded-2xl border border-[#4f9be0]/40 bg-gradient-to-b from-[#2c2c2e] to-[#1e1e20] text-sky shadow-[0_0_30px_rgb(79_155_224/.25)]">
                <Icon name={ic} className="h-8 w-8" />
                <i className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gold text-[12px] font-black not-italic text-[#3b2a00]">{i + 1}</i>
              </span>
              <b className="text-[16px] text-white">{t}</b><p className="mt-1 max-w-[240px] text-[13.5px] text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* payout methods marquee */}
      <section className="-mx-3 overflow-hidden md:-mx-5">
        <p className="mb-3 text-center text-[12px] font-bold uppercase tracking-[.18em] text-muted">Cash out your way</p>
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#1e1e20] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#1e1e20] to-transparent" />
          <div className="marquee flex w-max gap-3">
            {PAYS.concat(PAYS).map(([ic, n], i) => (
              <span key={i} className="flex flex-none items-center gap-2.5 rounded-full border border-line bg-ink-800 py-2 pl-2 pr-4"><img src={'/images/' + ic} alt="" className="h-7 w-7 rounded-md" /><b className="text-[14px] text-white">{n}</b></span>
            ))}
          </div>
        </div>
      </section>

      {/* final CTA */}
      <section className="relative overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-r from-[#323234] via-[#272729] to-[#3a3a1a] p-6 md:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-gold/25 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div><h2 className="text-[22px] font-extrabold text-white md:text-[26px]">{user ? 'New offers are waiting.' : 'Your first dollar is closer than you think.'}</h2><p className="mt-1 text-soft">{user ? 'Fresh tasks every day — the faster you start, the sooner you cash out.' : 'Join free and get a sign-up bonus right away.'}</p></div>
          {user ? <LinkButton href="/earn" kind="gold" size="lg">Find offers</LinkButton> : <Button kind="gold" size="lg" onClick={() => openAuth('join')}>Create free account</Button>}
        </div>
      </section>
    </div>
  );
}
