'use client';
import { useApp } from '@/components/AppProvider';
import { Loading, Panel, Table } from '@/components/ui';
import { avatar, fmt, payIcon } from '@/lib/client';

export default function Proof() {
  const { stats } = useApp();
  if (!stats) return <Loading />;
  return (
    <Panel pad={false} title="Payout Proofs" right={<span className="text-sm text-muted">Total paid: <b className="text-money">{fmt.money(stats.paidUsd)}</b></span>}>
      <Table head={['Date', 'Member', 'Method', 'Amount']} rows={stats.withdrawals.map((w) => [fmt.date(w.date), <span key="u" className="flex items-center gap-2"><img src={avatar(w.username)} alt="" className="h-5 w-5 rounded" />{w.username}</span>, <span key="m" className="flex items-center gap-2"><img src={payIcon(w.rewardName)} alt="" className="h-[18px] w-[18px]" />{w.rewardName}</span>, <b key="a" className="text-money">{fmt.money(w.usd)}</b>])} empty="No payouts yet." />
    </Panel>
  );
}
