'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, Modal, Msg } from './ui';
import { useApp } from './AppProvider';
import { MemberPage } from './member';
import { Empty, ErrorBox, Icon, Loading, cx } from './ui';
import { api, fmt } from '@/lib/client';

export const GROUPS = [['offers', 'Offers & Apps'], ['surveys', 'Surveys'], ['games', 'Games'], ['tasks', 'Tasks & PTC'], ['videos', 'Videos']];
const cat = (w) => w.category || 'offers';

function WallCard({ w }) {
  return (
    <Link href={'/wall/' + encodeURIComponent(w.id)} className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-ink-800 !text-soft transition hover:-translate-y-0.5 hover:border-brand-2">
      {w.badge && <span className="absolute right-2 top-2 z-10 rounded bg-gold px-1.5 py-px text-[10px] font-extrabold uppercase text-[#3b2a00]">{w.badge}</span>}
      <div className="flex h-[92px] items-center justify-center bg-black/25 px-4">{w.logo ? <img src={w.logo} alt={w.name} className="max-h-12 max-w-full" /> : <b className="text-xl" style={{ color: w.color || '#7fbfee' }}>{w.name}</b>}</div>
      <div className="px-3 py-2.5"><b className="block truncate text-[14px] text-white group-hover:text-sky">{w.name}</b><small className="block truncate text-[12px] text-muted">{w.description || (GROUPS.find((g) => g[0] === cat(w)) || [0, 'Offers'])[1]}</small></div>
    </Link>
  );
}

const EXTRAS = [['/refer', 'Refer friends', 'users'], ['/leaderboard', 'Contests', 'trophy']];

/** The blue "C" from the logo, with a small icon badge in the corner. */
function CMark({ ic, glow, badge }) {
  return (
    <span className="relative flex h-[92px] w-full items-center justify-center overflow-hidden bg-black/30">
      <span className="absolute h-20 w-20 rounded-full blur-2xl" style={{ background: glow }} />
      <img src="/images/logo-cb-icon.png" alt="" className="relative h-[60px] w-[60px] drop-shadow-[0_4px_12px_rgb(0_0_0/.6)]" />
      <span className="absolute bottom-2.5 right-[calc(50%-40px)] flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#111113]" style={{ background: badge }}><Icon name={ic} className="h-3.5 w-3.5 text-white" /></span>
    </span>
  );
}

function DailyCard() {
  const { user, setUser } = useApp();
  const [now, setNow] = useState(Date.now()), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = user ? user.faucetReadyAt - now : 0, ready = left <= 0;
  async function claim(e) {
    e.preventDefault(); if (!ready || busy) return; setBusy(true); setMsg('');
    try { const r = await api('faucet'); setUser(r.user); setMsg('+' + fmt.c(r.coins) + ' pts'); setTimeout(() => setMsg(''), 3000); } catch (x) { setMsg(x.message); } finally { setBusy(false); }
  }
  return (
    <Link href="/daily" className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-ink-800 !text-soft transition hover:-translate-y-0.5 hover:border-brand-2">
      {ready && <span className="absolute right-2 top-2 z-10 rounded bg-green-500 px-1.5 py-px text-[10px] font-extrabold uppercase text-white">Ready</span>}
      <CMark ic="check" glow="rgb(34 197 94 / .35)" badge="#16a34a" />
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className="min-w-0 flex-1"><b className="block truncate text-[14px] text-white">Daily Bonus</b>
          <small className="block truncate text-[12px] text-muted">{msg || (ready ? '+' + fmt.c(user ? user.faucetAmount : 0) + ' pts free' : 'Next in ' + fmt.dur(left))}</small></span>
        <button type="button" onClick={claim} disabled={!ready || busy} className="flex-none rounded-lg bg-green-600 px-2.5 py-1 text-[12px] font-bold text-white transition hover:bg-green-500 disabled:bg-white/10 disabled:text-muted">{busy ? '…' : 'Claim'}</button>
      </div>
    </Link>
  );
}

function PromoCard() {
  const { setUser } = useApp();
  const [open, setOpen] = useState(false), [code, setCode] = useState(''), [m, setM] = useState(null), [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setM(null);
    try { const r = await api('redeemPromo', { code }); setUser(r.user); setCode(''); setM({ k: 'ok', t: '+' + fmt.c(r.coins) + ' points added!' }); } catch (x) { setM({ k: 'err', t: x.message }); } finally { setBusy(false); }
  }
  return (
    <>
      <button type="button" onClick={() => { setM(null); setOpen(true); }} className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-ink-800 text-left transition hover:-translate-y-0.5 hover:border-brand-2">
        <CMark ic="tag" glow="rgb(249 115 22 / .3)" badge="#ea580c" />
        <div className="px-3 py-2.5"><b className="block truncate text-[14px] text-white group-hover:text-sky">Promo Code</b><small className="block truncate text-[12px] text-muted">Redeem a code for free points</small></div>
      </button>
      <Modal open={open} title="Redeem a promo code" onClose={() => setOpen(false)}>
        <p className="mb-3 text-[13.5px] text-muted">Codes are posted in Live Chat and during giveaways. Each code works once per account.</p>
        <form onSubmit={go} className="flex gap-2"><input autoFocus value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={24} placeholder="ENTER CODE" required /><Button kind="gold" type="submit" busy={busy}>Redeem</Button></form>
        {m && <div className="mt-3"><Msg kind={m.k} text={m.t} /></div>}
      </Modal>
    </>
  );
}

export default function WallsPage({ title, initial = 'all' }) {
  return <MemberPage title={title} side={false}><Inner title={title} initial={initial} /></MemberPage>;
}
function Inner({ title, initial }) {
  const { user } = useApp();
  const [all, setAll] = useState(null), [err, setErr] = useState(''), [g, setG] = useState(initial);
  useEffect(() => { api('offerwalls').then(setAll).catch((e) => setErr(e.message)); }, []);
  useEffect(() => { try { const c = new URLSearchParams(location.search).get('c'); if (c) setG(c); } catch (e) {} }, []);
  if (err) return <ErrorBox error={err} />;
  if (!all) return <Loading />;
  const walls = all.filter((w) => !w.disabled);
  const have = GROUPS.filter((x) => walls.some((w) => cat(w) === x[0]));
  const cur = g === 'all' || have.some((x) => x[0] === g) ? g : 'all';
  const shown = walls.filter((w) => cur === 'all' || cat(w) === cur);
  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[22px] font-bold text-white">{title}</h1><p className="text-[13px] text-muted">Pick an offerwall, complete tasks, get points.</p></div>
        {have.length > 1 && (
          <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-line bg-ink-800 p-1">
            {[['all', 'All']].concat(have).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setG(k)} className={cx('flex-none rounded-lg px-3 py-1.5 text-[13px] font-semibold', cur === k ? 'bg-brand text-white' : 'text-muted hover:text-white')}>{l}</button>
            ))}
          </div>
        )}
      </div>
      {shown.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{shown.map((w) => <WallCard key={w.id} w={w} />)}</div>
        : <Empty>No offerwalls here yet — check back soon!{user && user.role === 'admin' ? ' (Admin → Offerwalls.)' : ''}</Empty>}
      <section>
        <h2 className="mb-3 text-[17px] font-bold text-white">Bonuses</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"><DailyCard /><PromoCard /></div>
      </section>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {EXTRAS.map(([h, l, ic]) => (
          <Link key={h} href={h} className="flex items-center gap-2 rounded-full border border-line bg-ink-800 px-3.5 py-1.5 text-[13px] font-semibold !text-soft hover:border-brand-2 hover:!text-white"><Icon name={ic} className="h-4 w-4 text-[#7fbfee]" />{l}</Link>
        ))}
      </div>
    </div>
  );
}
