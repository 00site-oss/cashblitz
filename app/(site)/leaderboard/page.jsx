'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { ErrorBox, Loading, Panel, Table, Tabs, cx } from '@/components/ui';
import { api, avatar, fmt } from '@/lib/client';

export default function Leaderboard() {
  const { cpd } = useApp();
  const [period, setPeriod] = useState('daily'), [lb, setLb] = useState(null), [err, setErr] = useState(''), [now, setNow] = useState(Date.now());
  useEffect(() => { setLb(null); api('leaderboard', { period }).then(setLb).catch((e) => setErr(e.message)); }, [period]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const r = lb ? lb.rows : [];
  const Pod = ({ x, first }) => x ? (
    <div className={cx('flex flex-col items-center rounded-2xl border bg-ink-800 p-3 text-center', first ? 'border-gold/60 pb-6 shadow-[0_0_24px_rgb(255_200_61/.2)]' : 'mt-5 border-line')}>
      <img src={avatar(x.username)} alt="" className={cx('mb-1.5 rounded-full', first ? 'h-16 w-16' : 'h-12 w-12')} />
      <b className="max-w-full truncate text-white">{x.username}</b><span className="text-[13px] text-muted">#{x.rank} · {fmt.usd(x.coins, cpd)}</span>
      {x.prize ? <span className="mt-1 text-[13px] font-bold text-gold">+{fmt.c(x.prize)} pts prize</span> : null}
    </div>
  ) : <div />;
  return (
    <Panel pad={false} title="Contests & Leaderboards" right={<Tabs value={period} onChange={setPeriod} tabs={[['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['alltime', 'Hall of Fame']]} />}>
      {err ? <div className="p-4"><ErrorBox error={err} /></div> : !lb ? <Loading /> : (
        <>
          <div className="p-4">
            <p className="text-[13.5px] text-muted">{period === 'alltime' ? 'All-time top earners.' : <>Ends in <b className="text-gold">{fmt.dur(lb.end - now)}</b>{lb.mine && <> · You are <b className="text-money">#{lb.mine.rank}</b></>}. Only offer wall points count.</>}</p>
            {r.length > 0 && <div className="mx-auto mt-4 grid max-w-[560px] grid-cols-3 items-start gap-2.5"><Pod x={r[1]} /><Pod x={r[0]} first /><Pod x={r[2]} /></div>}
          </div>
          <Table head={['#', 'Member', 'Earned', 'Prize']} rows={r.map((x) => [x.rank, x.username, fmt.usd(x.coins, cpd), x.prize ? <span key="p" className="text-money">+{fmt.c(x.prize)}</span> : '—'])} empty="Nobody yet — complete an offer to take 1st place!" />
        </>
      )}
    </Panel>
  );
}
