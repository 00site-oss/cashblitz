'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import { ARROW, MemberPage, Notice } from './member';
import { Empty, ErrorBox, Icon, Loading, cx } from './ui';
import { api } from '@/lib/client';

export const GROUPS = [['offers', 'Offers & Apps'], ['surveys', 'Surveys'], ['games', 'Games'], ['tasks', 'Tasks & PTC'], ['videos', 'Videos']];
const cat = (w) => w.category || 'offers';

function WallCard({ w }) {
  return (
    <Link href={'/wall/' + encodeURIComponent(w.id)} className={cx('group relative flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-ink-800 p-4 text-center !text-soft transition hover:-translate-y-0.5 hover:border-line-strong', w.disabled && 'pointer-events-none opacity-50')}>
      {(w.disabled || w.badge) && <span className={cx('absolute right-2 top-2 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase', w.disabled ? 'bg-slate-600 text-white' : 'bg-gold text-[#3b2a00]')}>{w.disabled ? 'Paused' : w.badge}</span>}
      <div className="mb-1 flex h-16 w-full items-center justify-center rounded-xl bg-black/20 px-3">{w.logo ? <img src={w.logo} alt={w.name} className="max-h-11 max-w-full" /> : <b className="text-lg" style={{ color: w.color || '#7fbfee' }}>{w.name}</b>}</div>
      <b className="text-[14.5px] text-white">{w.name}</b>
      <p className="text-[12.5px] text-muted">{w.disabled ? 'Temporarily unavailable' : w.description || (GROUPS.find((g) => g[0] === cat(w)) || [0, 'Offers'])[1]}</p>
      <span className="mt-auto flex items-center gap-1 pt-1 text-[13px] font-bold text-sky group-hover:text-white">Start earning {ARROW}</span>
    </Link>
  );
}

function Extras() {
  const { me } = useApp();
  const x = [['/daily', 'Daily bonus', 'Free points every hour', 'bg-green-600', 'check'], ['/promo', 'Promo codes', 'Redeem free points', 'bg-orange-500', 'tag'], ['/refer', 'Refer friends', ((me && me.referralPercent) || 10) + '% of their earnings', 'bg-brand', 'users'], ['/leaderboard', 'Contests', 'Daily & weekly prizes', 'bg-purple-600', 'trophy']];
  return (
    <section>
      <h2 className="mb-3 text-[19px] font-bold text-white">More ways to earn</h2>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {x.map(([h, t, s, bg, ic]) => (
          <Link key={h} href={h} className="flex items-center gap-3 rounded-xl border border-line bg-ink-800 p-3 !text-soft hover:border-line-strong">
            <span className={cx('flex h-10 w-10 flex-none items-center justify-center rounded-lg text-white', bg)}><Icon name={ic} className="h-5 w-5" /></span>
            <span className="flex-1"><b className="block text-white">{t}</b><small className="text-[12.5px] text-muted">{s}</small></span>{ARROW}
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function WallsPage({ title, initial = 'all' }) {
  return <MemberPage title={title}><Inner title={title} initial={initial} /></MemberPage>;
}
function Inner({ title, initial }) {
  const { user } = useApp();
  const [walls, setWalls] = useState(null), [err, setErr] = useState(''), [g, setG] = useState(initial);
  useEffect(() => { api('offerwalls').then(setWalls).catch((e) => setErr(e.message)); }, []);
  useEffect(() => { try { const c = new URLSearchParams(location.search).get('c'); if (c) setG(c); } catch (e) {} }, []);
  if (err) return <ErrorBox error={err} />;
  if (!walls) return <Loading />;
  const have = GROUPS.filter((x) => walls.some((w) => cat(w) === x[0]));
  const shown = walls.filter((w) => g === 'all' || cat(w) === g);
  return (
    <>
      <Notice />
      <section>
        <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[19px] font-bold text-white">{title}</h2>{walls.length > 0 && <span className="text-sm text-muted">{walls.length} available</span>}</div>
        {have.length > 1 && (
          <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
            {[['all', 'All']].concat(have).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setG(k)} className={cx('flex flex-none items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold', g === k ? 'border-brand-2 bg-brand text-white' : 'border-line bg-ink-800 text-soft hover:text-white')}>
                {l}<span className="rounded-full bg-white/15 px-1.5 text-[11px]">{k === 'all' ? walls.length : walls.filter((w) => cat(w) === k).length}</span>
              </button>
            ))}
          </div>
        )}
        {shown.length ? <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4">{shown.map((w) => <WallCard key={w.id} w={w} />)}</div>
          : <Empty>Nothing here yet — check back soon!{user && user.role === 'admin' ? ' (Admin → Offerwalls; set the category.)' : ''}</Empty>}
      </section>
      <Extras />
    </>
  );
}
