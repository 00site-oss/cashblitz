'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage, Notice } from '@/components/member';
import { Bar, Button, Card, ErrorBox, LinkButton, Loading, Msg } from '@/components/ui';
import { api, fmt } from '@/lib/client';

const COLORS = ['#3f8fd6', '#43a047', '#e0663a', '#9c5bd1', '#d4a017', '#26a69a'];

export default function Dashboard() {
  return <MemberPage title="Dashboard"><Inner /></MemberPage>;
}
function Inner() {
  const { me, user, cpd, refreshMe, setUser } = useApp();
  const [goal, setGoal] = useState(null), [walls, setWalls] = useState(null), [err, setErr] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    refreshMe();
    Promise.all([api('dailyGoal'), api('offerwalls')]).then(([g, w]) => { setGoal(g); setWalls(w.filter((x) => !x.disabled)); }).catch((e) => setErr(e.message));
  }, [refreshMe]);
  if (err) return <ErrorBox error={err} />;
  if (!goal || !walls) return <Loading />;
  const d = (me && me.dash) || { pendingUsd: 0, paidUsd: 0 }, pct = Math.round((goal.done / goal.need) * 100);
  async function claim() {
    setBusy(true); setMsg('');
    try { const r = await api('claimGoal'); setUser(r.user); setGoal(await api('dailyGoal')); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  }
  return (
    <>
      <Notice />
      <div className="grid gap-3 md:grid-cols-[1.3fr_1fr]">
        <Card className="bg-gradient-to-br from-[#2560a0] to-[#173d68] p-5">
          <span className="text-[13px] text-[#cfe3f7]">Your balance</span>
          <b className="block text-[34px] font-extrabold leading-tight text-white">{fmt.usd(user.balance, cpd)}</b>
          <small className="text-[13px] text-[#cfe3f7]">{fmt.c(user.balance)} points</small>
          <div className="mt-4 flex gap-2"><LinkButton href="/cashout" kind="orange">Cash Out</LinkButton><LinkButton href="/earn" kind="ghost">Earn Points</LinkButton></div>
        </Card>
        <Card className="grid grid-cols-2 gap-3 p-4">
          <div><span className="text-[12.5px] text-muted">Pending</span><b className="block text-xl text-white">{fmt.money(d.pendingUsd)}</b></div>
          <div><span className="text-[12.5px] text-muted">Cashed out</span><b className="block text-xl text-white">{fmt.money(d.paidUsd)}</b></div>
          <div className="col-span-2"><span className="text-[13px] font-bold text-white">Level {user.level}</span><Bar pct={user.levelPct} className="my-1.5" /><small className="text-[12px] text-muted">{fmt.c(Math.max(0, user.nextLevelAt - user.lifetime))} pts to level {user.level + 1}</small></div>
        </Card>
      </div>
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-[160px]"><b className="block text-white">Daily goal</b><span className="text-[13px] text-muted">{goal.done} of {goal.need} tasks{goal.coins ? ' → ' + fmt.usd(goal.coins, cpd) + ' bonus' : ''}</span></div>
        <Bar pct={pct} className="min-w-[120px] flex-1" />
        {goal.claimed ? <span className="font-bold text-money">Claimed ✓</span> : goal.ready ? <Button kind="green" size="sm" busy={busy} onClick={claim}>Claim</Button> : <span className="text-muted">{pct}%</span>}
        {msg && <div className="w-full"><Msg text={msg} /></div>}
      </Card>
      <h2 className="text-[19px] font-bold text-white">Start earning</h2>
      {walls.length ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {walls.slice(0, 8).map((w, i) => (
            <Link key={w.id} href={'/wall/' + encodeURIComponent(w.id)} className="flex items-center gap-3 rounded-xl border border-line bg-ink-800 p-3 !text-soft hover:border-line-strong">
              <i className="flex h-11 w-11 flex-none items-center justify-center overflow-hidden rounded-lg text-lg font-bold not-italic text-white" style={{ background: w.color || COLORS[i % 6] }}>{w.logo ? <img src={w.logo} alt="" className="max-h-9 max-w-9" /> : String(w.name).charAt(0)}</i>
              <span className="min-w-0 flex-1"><b className="block truncate text-white">{w.name}</b><small className="block truncate text-[12.5px] text-muted">{w.description || w.badge || 'Earn points'}</small></span>
              <em className="rounded-lg bg-brand px-3 py-1 text-xs font-bold not-italic text-white">Earn</em>
            </Link>
          ))}
        </div>
      ) : <p className="text-muted">No offer walls are switched on yet.</p>}
    </>
  );
}
