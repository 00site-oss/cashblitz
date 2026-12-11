'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { aapi, useAdmin, useLoad } from './AdminShell';
import { Card, ErrorBox, Icon, Loading, Panel } from '../ui';
import { avatar, fmt } from '@/lib/client';

export default function Overview() {
  const { refresh, cpd } = useAdmin();
  const [s, , err] = useLoad(() => aapi('adminStats'));
  useEffect(() => { refresh(); }, [refresh]);
  if (err) return <ErrorBox error={err} />;
  if (!s) return <Loading />;
  const max = Math.max(1, ...s.chart.map((d) => d.coins)), week = s.chart.slice(-7).reduce((a, d) => a + d.coins, 0);
  const todo = [];
  if (s.pendingCount) todo.push(['wallet', s.pendingCount + ' withdrawal' + (s.pendingCount > 1 ? 's' : '') + ' waiting', fmt.usd(s.pendingCoins, cpd) + ' to pay', '/admin/withdrawals', 'Review']);
  if (s.heldCount) todo.push(['shield', s.heldCount + ' big offer' + (s.heldCount > 1 ? 's' : '') + ' on hold', fmt.c(s.heldCoins) + ' pts — release if the member shows proof', '/admin/held', 'Review']);
  if (s.openTickets) todo.push(['ticket', s.openTickets + ' open support ticket' + (s.openTickets > 1 ? 's' : ''), 'Members are waiting for a reply', '/admin/tickets', 'Open']);
  if (s.flagged) todo.push(['shield', s.flagged + ' flagged / muted / banned member' + (s.flagged > 1 ? 's' : ''), 'Check for fraud', '/admin/users', 'View']);
  const kpi = (l, v, sub, tone) => <Card className="p-4"><span className="text-[12.5px] text-muted">{l}</span><b className={'block text-2xl font-extrabold ' + (tone || 'text-white')}>{v}</b><small className="text-[12px] text-muted">{sub}</small></Card>;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpi('Members', fmt.c(s.members), (s.newToday ? '+' + s.newToday + ' today' : 'no new today') + ' · ' + s.online + ' online')}
        {kpi('Paid out', fmt.money(s.paidUsd), 'all time', 'text-money')}
        {kpi('Pending payouts', s.pendingCount, fmt.usd(s.pendingCoins, cpd), s.pendingCount ? 'text-orange-300' : '')}
        {kpi('Owed to members', fmt.usd(s.owedCoins, cpd), 'unpaid balances')}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Needs attention">
          {todo.length ? todo.map(([ic, t, sub, h, cta]) => (
            <Link key={t} href={h} className="mb-2 flex items-center gap-3 rounded-xl border border-line bg-black/15 p-3 !text-soft last:mb-0 hover:border-line-strong">
              <i className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/20 text-orange-300"><Icon name={ic} className="h-5 w-5" /></i>
              <span className="flex-1"><b className="block text-white">{t}</b><small className="text-[12.5px] text-muted">{sub}</small></span><em className="text-[13px] font-bold not-italic text-sky">{cta}</em>
            </Link>
          )) : <p className="flex items-center gap-2 text-money"><Icon name="check" className="h-5 w-5" />All caught up — nothing waiting.</p>}
        </Panel>
        <Panel title={<>Offer points <small className="font-normal text-muted">last 14 days · {fmt.c(week)} this week</small></>}>
          <div className="flex h-[150px] items-end gap-1.5">
            {s.chart.map((d) => { const dd = new Date(d.day); return (
              <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={fmt.c(d.coins) + ' pts · ' + d.signups + ' signups'}>
                <i className="w-full rounded-t bg-gradient-to-t from-[#2a78c8] to-[#7fd6ff]" style={{ height: Math.max(2, (d.coins / max) * 100) + '%' }} />
                <span className="text-[9.5px] text-muted">{dd.getUTCMonth() + 1}/{dd.getUTCDate()}</span>
              </div>
            ); })}
          </div>
        </Panel>
      </div>
      <Panel title="Recent activity" right={<Link href="/admin/postbacks" className="text-sm">Postback log</Link>}>
        {s.recent.length ? s.recent.slice(0, 6).map((r, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line/60 py-2 last:border-0">
            <img src={avatar(r.username)} alt="" className="h-7 w-7 rounded-full" /><span className="min-w-0 flex-1 truncate text-[13.5px]"><b className="text-white">{r.username}</b> {r.description}</span>
            <em className={'text-[13px] font-bold not-italic ' + (r.amount < 0 ? 'text-red-300' : 'text-money')}>{r.amount > 0 ? '+' : ''}{fmt.c(r.amount)}</em><small className="w-16 text-right text-[12px] text-muted">{fmt.ago(r.date)}</small>
          </div>
        )) : <p className="text-muted">No offers completed yet.</p>}
      </Panel>
    </>
  );
}
