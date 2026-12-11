'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, avatar, getToken, setToken } from '@/lib/client';
import { Button, Field, Icon, Loading, Msg, cx, formData } from '../ui';

export const aapi = (action, params) => api(action, params, 'admin');
const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

export const GROUPS = [
  [null, [['overview', 'Overview', '', 'chart']]],
  ['Members', [['users', 'Members', '', 'users'], ['tickets', 'Support tickets', 'openTickets', 'ticket'], ['chat', 'Chat', '', 'chat']]],
  ['Payouts', [['withdrawals', 'Withdrawals', 'pendingCount', 'wallet'], ['rewards', 'Rewards & stock', '', 'cart'], ['payouts', 'Crypto payouts', '', 'coins'], ['giftbit', 'Gift cards', '', 'gift']]],
  ['Earning', [['held', 'Held offers', 'heldCount', 'shield'], ['walls', 'Offerwalls', '', 'list'], ['postbacks', 'Postback log', '', 'link'], ['promos', 'Promo codes', '', 'tag'], ['leaderboard', 'Contests', '', 'trophy'], ['event', 'Spin event', '', 'spark']]],
  ['System', [['settings', 'Settings', '', 'gear'], ['import', 'Import from Sheet', '', 'drop'], ['logs', 'Admin logs', '', 'log']]]
];
const MENU = GROUPS.flatMap((g) => g[1]);

export default function AdminShell({ children }) {
  const [state, setState] = useState('loading'), [me, setMe] = useState(null), [stats, setStats] = useState(null), [open, setOpen] = useState(false), [msg, setMsg] = useState('');
  const path = usePathname(), cur = path.split('/')[2] || 'overview';
  const refresh = useCallback(async () => { try { const s = await aapi('adminStats'); setStats(s); return s; } catch (e) { return null; } }, []);
  useEffect(() => {
    if (!getToken('admin')) { setState('login'); return; }
    aapi('me').then((m) => { if (m.user.role !== 'admin') throw new Error('This account is not an admin.'); setMe(m); return aapi('adminStats'); })
      .then((s) => { setStats(s); setState('ok'); })
      .catch((e) => { setToken('', 'admin'); setMsg(/log ?in|session/i.test(e.message) ? '' : e.message); setState('login'); });
  }, []);
  useEffect(() => { setOpen(false); }, [path]);
  if (state === 'loading') return <div className="min-h-screen"><Loading /></div>;
  if (state === 'login') return <Login msg={msg} />;
  const mt = MENU.find((m) => m[0] === cur);
  async function logout() { try { await aapi('logout'); } catch (e) {} setToken('', 'admin'); location.href = '/admin'; }
  return (
    <Ctx.Provider value={{ me, stats, refresh, cpd: me.coinsPerDollar || 1000 }}>
      <div className="flex min-h-screen">
        <aside className={cx('fixed inset-y-0 left-0 z-50 flex w-[230px] flex-col overflow-y-auto border-r border-line bg-[#0e2238] p-3 transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
          <Link href="/admin" className="mb-3 flex items-center gap-2 px-2 py-1"><img src="/images/logo-cb.png" alt="CashBlitz" className="h-7 w-auto" /><span className="rounded bg-brand px-1.5 text-[11px] font-bold text-white">Admin</span></Link>
          {GROUPS.map(([g, items], i) => (
            <div key={i}>
              {g && <div className="mb-1 mt-3 px-2 text-[11px] font-bold uppercase tracking-wider text-muted/70">{g}</div>}
              {items.map(([k, l, n, ic]) => {
                const c = n && stats ? stats[n] : 0;
                return <Link key={k} href={k === 'overview' ? '/admin' : '/admin/' + k} className={cx('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-semibold', cur === k ? 'bg-brand !text-white' : '!text-soft hover:bg-white/5')}><Icon name={ic} className="h-4 w-4" /><span className="flex-1">{l}</span>{c ? <i className="rounded-full bg-orange-500 px-1.5 text-[11px] font-bold not-italic text-white">{c}</i> : null}</Link>;
              })}
            </div>
          ))}
          <div className="mt-auto border-t border-line pt-2">
            <Link href="/" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] !text-soft hover:bg-white/5"><Icon name="home" className="h-4 w-4" />Member site</Link>
            <button type="button" onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] text-[#ff9a8f] hover:bg-white/5"><Icon name="out" className="h-4 w-4" />Log out</button>
          </div>
        </aside>
        {open && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setOpen(false)} />}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-[#0f2744]/95 px-4 py-3 backdrop-blur">
            <button type="button" onClick={() => setOpen(true)} className="rounded-md p-1.5 text-white hover:bg-white/10 md:hidden" aria-label="Menu"><Icon name="list" className="h-5 w-5" /></button>
            <h1 className="flex-1 text-lg font-bold text-white">{mt ? mt[1] : 'Admin'}</h1>
            <a href="/" target="_blank" rel="noopener" className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold !text-soft hover:bg-white/5">View site</a>
            <span className="hidden items-center gap-2 text-sm md:flex"><img src={avatar(me.user.username)} alt="" className="h-7 w-7 rounded-full" />{me.user.username}</span>
          </header>
          <main className="mx-auto flex max-w-[1200px] flex-col gap-4 p-4">{children}</main>
        </div>
      </div>
    </Ctx.Provider>
  );
}

function Login({ msg: first }) {
  const [msg, setMsg] = useState(first || ''), [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    try { const r = await api('adminLogin', formData(e.currentTarget), 'admin'); setToken(r.token, 'admin'); location.reload(); } catch (x) { setMsg(x.message); setBusy(false); }
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={go} autoComplete="off" className="flex w-full max-w-[380px] flex-col gap-3 rounded-2xl border border-line bg-ink-800 p-6 shadow-2xl">
        <img src="/images/logo-cb.png" alt="CashBlitz" className="mx-auto h-12" />
        <h2 className="text-center text-lg font-bold text-white">Admin Panel Login</h2>
        <Field label="Username"><input name="username" required autoComplete="username" /></Field>
        <Field label="Password"><input name="password" type="password" required autoComplete="current-password" /></Field>
        <Field label="PIN code (if set)"><input name="pin" type="password" inputMode="numeric" maxLength={12} /></Field>
        <Msg text={msg} />
        <Button kind="green" size="lg" type="submit" busy={busy}>Login</Button>
        <a href="/" className="text-center text-[13px]">← Back to site</a>
      </form>
    </div>
  );
}

/** Loads data for an admin page; returns [data, reload, error]. */
export function useLoad(fn, deps = []) {
  const [data, setData] = useState(null), [err, setErr] = useState('');
  const load = useCallback(() => { setErr(''); return fn().then(setData).catch((e) => setErr(e.message)); }, deps); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  return [data, load, err];
}
export function settingsMap(list) { const o = {}; (list || []).forEach((x) => { o[x.key] = x.value; }); return o; }
