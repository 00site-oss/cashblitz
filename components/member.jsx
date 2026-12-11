'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from './AppProvider';
import { explorer } from '@/lib/client';
import { Button, Card, Icon, Loading, cx } from './ui';

const SUB = [['/dashboard', 'Dashboard', 'home'], ['/daily', 'Daily Bonus', 'check'], ['/promo', 'Promo Codes', 'tag'], ['/refer', 'Referrals', 'users'], ['/account', 'My Account', 'user']];

/** Members-only page: shows a join prompt to guests and the small side menu to members. */
export function MemberPage({ title, children, side = true }) {
  const { user, ready, openAuth } = useApp();
  const path = usePathname();
  if (!ready) return <Loading />;
  if (!user) {
    return (
      <Card className="mx-auto my-6 max-w-[520px] p-6 text-center">
        <h2 className="mb-2 text-lg font-bold text-white">{title}</h2>
        <p className="mb-4 text-muted">Members only — create a free account or log in to continue.</p>
        <div className="flex justify-center gap-2"><Button kind="green" size="lg" onClick={() => openAuth('join')}>Register for Free</Button><Button kind="ghost" size="lg" onClick={() => openAuth('login')}>Login</Button></div>
      </Card>
    );
  }
  if (!side) return children;
  return (
    <div className="grid gap-4 md:grid-cols-[190px_1fr]">
      <nav className="no-scrollbar flex gap-1 overflow-x-auto md:flex-col md:self-start md:rounded-2xl md:border md:border-line md:bg-ink-800 md:p-2">
        {SUB.map(([h, l, ic]) => {
          const on = path === h || (h === '/refer' && path === '/referrals');
          return <Link key={h} href={h} className={cx('flex flex-none items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-semibold', on ? 'bg-brand !text-white' : '!text-soft hover:bg-white/5 hover:!text-white')}><Icon name={ic} className={cx('h-4 w-4', on ? 'text-white' : 'text-[#7fbfee]')} />{l}</Link>;
        })}
      </nav>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </div>
  );
}

/** Shows how a withdrawal was delivered: gift link, crypto transaction or note. */
export function PayRef({ w }) {
  if (w.giftLink) return <a className="inline-block rounded-md bg-green-600 px-2.5 py-1 text-xs font-bold !text-white" target="_blank" rel="noopener" href={w.giftLink}>Open gift card</a>;
  if (w.txHash) {
    const short = w.txHash.slice(0, 10) + '…' + w.txHash.slice(-6), demo = String(w.payoutId || '').startsWith('DEMO-'), url = explorer(w.currency, encodeURIComponent(w.txHash));
    return <span title={w.txHash}>TX: {url && !demo ? <a className="mono" target="_blank" rel="noopener" href={url}>{short}</a> : <span className="mono">{short}</span>}{w.cryptoAmount ? <div className="text-xs text-muted">{w.cryptoAmount} {String(w.currency).toUpperCase()}</div> : null}</span>;
  }
  if (w.status === 'Processing') return <span className="text-gold">⚡ Sending…{w.note && <div className="text-xs text-muted">{w.note}</div>}</span>;
  if (w.note) return /\s/.test(w.note) ? <span className="text-[13px]">{w.note}</span> : <span className="mono select-all">{w.note}</span>;
  return <span className="text-muted">{w.address ? String(w.address).slice(0, 14) + (String(w.address).length > 14 ? '…' : '') : '—'}</span>;
}

export function Notice() {
  const { me } = useApp();
  if (!me || !me.announcement) return null;
  return <div className="flex items-center gap-3 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-[14px] text-[#ffe9a8]"><Icon name="bell" className="h-5 w-5 flex-none text-gold" />{me.announcement}</div>;
}

export const ARROW = <svg viewBox="0 0 24 24" className="h-4 w-4"><path d="M5 12h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
