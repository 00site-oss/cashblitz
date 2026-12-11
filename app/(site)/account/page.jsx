'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage, PayRef } from '@/components/member';
import { Badge, Bar, Button, Card, ErrorBox, Field, Loading, Msg, Panel, Tabs, formData } from '@/components/ui';
import { api, avatar, fmt } from '@/lib/client';

export default function Account() { return <MemberPage title="My Account"><Inner /></MemberPage>; }

function Inner() {
  const { user, cpd, refreshMe, setUser } = useApp();
  const [o, setO] = useState(null), [w, setW] = useState(null), [err, setErr] = useState(''), [tab, setTab] = useState('withdrawals');
  const [am, setAm] = useState(null), [pm, setPm] = useState(null), [busy, setBusy] = useState(false), [ref, setRef] = useState('');
  useEffect(() => {
    try { const t = new URLSearchParams(location.search).get('tab'); if (t) setTab(t); } catch (e) {}
    refreshMe().then((m) => m && setRef(m.user.refCode || ''));
    Promise.all([api('myOffers'), api('myWithdrawals')]).then(([a, b]) => { setO(a); setW(b); }).catch((e) => setErr(e.message));
  }, [refreshMe]);
  if (err) return <ErrorBox error={err} />;
  if (!o || !w) return <Loading />;
  const Row = ({ main, sub, right, badge }) => (
    <div className="flex items-center justify-between gap-3 border-b border-line/60 px-4 py-3 last:border-0">
      <div className="min-w-0"><b className="block truncate text-[14px] text-white">{main}</b><small className="text-[12.5px] text-muted">{sub}</small></div>
      <div className="flex flex-none flex-col items-end gap-1">{badge}<span className="text-[13.5px] font-bold text-white">{right}</span></div>
    </div>
  );
  const lists = {
    withdrawals: w.map((x) => <Row key={x.id} main={x.rewardName} sub={<>{fmt.date(x.requested)} · {fmt.c(x.coins)} pts<span className="mt-1 block"><PayRef w={x} /></span></>} right={fmt.money(x.usd)} badge={<Badge s={x.status} />} />),
    completed: o.completed.map((x, i) => <Row key={i} main={x.description} sub={fmt.dt(x.date)} right={'+' + fmt.c(x.amount) + ' pts'} badge={<Badge s={x.status} />} />),
    held: o.held.map((x, i) => <Row key={i} main={x.description} sub={x.releaseAt ? <>Releases {fmt.date(x.releaseAt)} · or sooner if you send proof to <Link href="/help/support">support</Link></> : fmt.dt(x.date)} right={fmt.c(x.amount) + ' pts'} badge={<Badge s="Held">On hold</Badge>} />),
    chargebacks: o.chargebacks.map((x, i) => <Row key={i} main={x.description} sub={fmt.dt(x.date)} right={fmt.c(x.amount) + ' pts'} />)
  };
  const empty = { withdrawals: 'No withdrawals yet.', completed: 'No completed offers yet.', held: 'No offers on hold.', chargebacks: 'No chargebacks. Nice!' };
  async function saveAcc(e) {
    e.preventDefault(); const f = e.currentTarget; setBusy(true); setAm(null);
    try { const r = await api('updateAccount', formData(f)); setUser(r.user); f.currentPassword.value = f.newPassword.value = ''; setAm({ k: 'ok', t: 'Saved!' }); } catch (x) { setAm({ k: 'err', t: x.message }); } finally { setBusy(false); }
  }
  async function prof(p, ok) { setPm(null); try { const r = await api('updateProfile', p); setUser(r.user); setPm({ k: 'ok', t: ok(r.user) }); } catch (x) { setPm({ k: 'err', t: x.message }); } }
  return (
    <>
      <Card className="flex flex-wrap items-center gap-4 p-4">
        <img src={avatar(user.username)} alt="" className="h-16 w-16 rounded-full" />
        <div className="min-w-[200px] flex-1">
          <h2 className="text-xl font-bold text-white">{user.username}</h2>
          <small className="text-[12.5px] text-muted">Member since {fmt.date(user.joined)} · ID <span className="mono select-all">{user.id}</span></small>
          <div className="mt-2 flex items-center gap-2.5"><b className="text-[13px] text-white">Level {user.level}</b><Bar pct={user.levelPct} className="max-w-[200px] flex-1" /><span className="text-[12px] text-muted">{fmt.c(Math.max(0, user.nextLevelAt - user.lifetime))} pts to level {user.level + 1}</span></div>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">{[['Balance', fmt.usd(user.balance, cpd)], ['Total earned', fmt.c(user.lifetime)], ['Referrals', o.referred]].map(([l, v]) => <div key={l}><span className="text-[12px] text-muted">{l}</span><b className="block text-lg text-white">{v}</b></div>)}</div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <Panel title="Settings">
          <form onSubmit={saveAcc} className="flex flex-col gap-3">
            <Field label="Email"><input type="email" name="email" defaultValue={user.email} /></Field>
            <Field label="New password" hint="(leave empty to keep)"><input type="password" name="newPassword" autoComplete="new-password" /></Field>
            <Field label="Current password" hint="(needed to save)"><input type="password" name="currentPassword" required autoComplete="current-password" /></Field>
            <div className="flex items-center gap-3"><Button type="submit" busy={busy}>Save</Button>{am && <Msg kind={am.k} text={am.t} />}</div>
          </form>
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
            <Field label="Referral code"><div className="flex gap-2"><input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={20} /><Button kind="ghost" size="sm" onClick={() => prof({ refCode: ref }, () => 'Referral code changed.')}>Change</Button></div></Field>
            <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" defaultChecked={!!user.hideLevel} onChange={(e) => prof({ hideLevel: e.target.checked }, (u) => (u.hideLevel ? 'Level hidden in chat.' : 'Level shown in chat.'))} /> Hide my level in chat</label>
            {pm && <Msg kind={pm.k} text={pm.t} />}
          </div>
        </Panel>
        <Panel pad={false} title="History">
          <div className="border-b border-line p-2"><Tabs value={tab} onChange={setTab} tabs={[['withdrawals', 'Withdrawals'], ['completed', 'Offers'], ['held', 'On hold', o.held.length], ['chargebacks', 'Chargebacks']]} /></div>
          <div className="max-h-[520px] overflow-y-auto">{lists[tab] && lists[tab].length ? lists[tab] : <p className="p-4 text-muted">{empty[tab]}</p>}</div>
        </Panel>
      </div>
    </>
  );
}
