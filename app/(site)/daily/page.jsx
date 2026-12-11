'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage } from '@/components/member';
import { Bar, Button, ErrorBox, Loading, Msg, Panel } from '@/components/ui';
import { api, fmt } from '@/lib/client';

export default function Daily() { return <MemberPage title="Daily Bonus & Faucet"><Inner /></MemberPage>; }
function Inner() {
  const { me, user, setUser, refreshMe } = useApp();
  const [poll, setPoll] = useState(null), [err, setErr] = useState(''), [now, setNow] = useState(Date.now()), [fm, setFm] = useState(null), [pm, setPm] = useState(''), [choice, setChoice] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { refreshMe(); api('poll').then(setPoll).catch((e) => setErr(e.message)); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [refreshMe]);
  if (err) return <ErrorBox error={err} />;
  if (!poll) return <Loading />;
  const left = user.faucetReadyAt - now;
  async function claim() {
    setBusy(true); setFm(null);
    try { const r = await api('faucet'); setUser(r.user); setFm({ k: 'ok', t: '+' + fmt.c(r.coins) + ' points added!' }); } catch (e) { setFm({ k: 'err', t: e.message }); } finally { setBusy(false); }
  }
  async function vote(e) {
    e.preventDefault(); if (choice == null) return setPm('Pick an answer first.');
    try { const r = await api('pollVote', { choice }); setUser(r.user); setPoll(r); } catch (x) { setPm(x.message); }
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title="Faucet">
        <div className="flex flex-col items-center gap-2 text-center">
          <img src="/images/ic-faucet.svg" alt="" width="64" />
          <div className="text-[32px] font-extrabold text-gold">+{fmt.c(user.faucetAmount)}</div>
          <div className="text-[13px] text-muted">points every {me.faucetMinutes} minutes · bigger at higher levels (you are level {user.level})</div>
          <div className="font-bold text-white">{left > 0 ? 'Next claim in ' + fmt.dur(left) : 'Ready!'}</div>
          <Button kind="green" size="lg" disabled={left > 0} busy={busy} onClick={claim}>Claim Free Points</Button>
          {fm && <Msg kind={fm.k} text={fm.t} />}
        </div>
      </Panel>
      <Panel title="Daily Bonus Poll">
        <p className="mb-3 font-semibold text-white">{poll.question}</p>
        {poll.voted != null ? (
          <>
            {poll.options.map((o, i) => (
              <div key={i} className="mb-2.5"><div className="mb-1 flex justify-between text-[13.5px]"><span>{o.label}{poll.voted === i && <b className="ml-1 text-money">✓</b>}</span><span className="text-muted">{o.pct}%</span></div><Bar pct={o.pct} /></div>
            ))}
            <p className="text-[13px] text-muted">Thanks for voting! New poll tomorrow.</p>
          </>
        ) : (
          <form onSubmit={vote} className="flex flex-col gap-2">
            {poll.options.map((o, i) => <label key={i} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[14px] hover:bg-white/5"><input type="radio" name="c" onChange={() => setChoice(i)} /> {o.label}</label>)}
            <div><Button kind="green" type="submit">Vote{poll.coins ? ' (+' + poll.coins + ' pts)' : ''}</Button></div>
            <Msg text={pm} />
          </form>
        )}
      </Panel>
    </div>
  );
}
