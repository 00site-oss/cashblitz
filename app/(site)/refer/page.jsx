'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage } from '@/components/member';
import { Button, ErrorBox, Loading, Panel, Table } from '@/components/ui';
import { api, fmt } from '@/lib/client';

function Copy({ value }) {
  const [ok, setOk] = useState(false);
  return <div className="flex gap-2"><input readOnly value={value} onFocus={(e) => e.target.select()} /><Button kind="green" size="sm" onClick={() => { navigator.clipboard.writeText(value).then(() => setOk(true)).catch(() => {}); }}>{ok ? 'Copied!' : 'Copy'}</Button></div>;
}

export default function Refer() { return <MemberPage title="Referrals"><Inner /></MemberPage>; }
function Inner() {
  const { me, user, cpd } = useApp();
  const [r, setR] = useState(null), [err, setErr] = useState('');
  useEffect(() => { api('referrals').then(setR).catch((e) => setErr(e.message)); }, []);
  if (err) return <ErrorBox error={err} />;
  if (!r) return <Loading />;
  const base = ((me && me.siteUrl) || (typeof location !== 'undefined' ? location.origin : '')).replace(/\/?$/, '/');
  const link = base + '?ref=' + encodeURIComponent(user.refCode || user.username);
  const banner = '<a href="' + link + '"><img src="' + base + 'images/logo-cb.png" alt="CashBlitz - Earn Cash Online" width="300"></a>';
  return (
    <>
      <Panel title="Referral Link & Banner">
        <p className="mb-3">Earn <b className="text-gold">{r.percent}%</b> of every offer your referrals complete — for life, at no cost to them.</p>
        <b className="mb-1.5 block text-[13px] text-white">Your referral link</b><Copy value={link} />
        <b className="mb-1.5 mt-4 block text-[13px] text-white">Banner for forums &amp; websites</b>
        <div className="mb-2 rounded-xl bg-[#151517] p-4 text-center"><img src="/images/logo-cb.png" alt="" className="mx-auto h-[60px]" /></div>
        <Copy value={banner} />
        <div className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {[['Referrals', r.list.length], ['Earned', fmt.c(r.total) + ' pts'], ['Value', fmt.usd(r.total, cpd)], ['Commission', r.percent + '%']].map(([l, v]) => <div key={l} className="rounded-xl border border-line bg-black/15 p-3"><span className="text-[12px] text-muted">{l}</span><b className="block text-lg text-white">{v}</b></div>)}
        </div>
      </Panel>
      <Panel title="My Referrals" pad={false}>
        <Table head={['Member', 'Joined', 'Level', 'You earned']} rows={r.list.map((x) => [x.username, fmt.date(x.joined), 'Lv ' + x.level, fmt.c(x.earned) + ' pts'])} empty="No referrals yet — share your link above." />
      </Panel>
    </>
  );
}
