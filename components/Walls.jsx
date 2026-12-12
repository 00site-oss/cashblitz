'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import { MemberPage } from './member';
import { Empty, ErrorBox, Icon, Loading, cx } from './ui';
import { api } from '@/lib/client';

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

const EXTRAS = [['/daily', 'Daily bonus', 'check'], ['/promo', 'Promo codes', 'tag'], ['/refer', 'Refer friends', 'users'], ['/leaderboard', 'Contests', 'trophy']];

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
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {EXTRAS.map(([h, l, ic]) => (
          <Link key={h} href={h} className="flex items-center gap-2 rounded-full border border-line bg-ink-800 px-3.5 py-1.5 text-[13px] font-semibold !text-soft hover:border-brand-2 hover:!text-white"><Icon name={ic} className="h-4 w-4 text-[#7fbfee]" />{l}</Link>
        ))}
      </div>
    </div>
  );
}
