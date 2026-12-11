'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useApp } from './AppProvider';
import { api, avatar, fmt, payIcon } from '@/lib/client';
import { Button, Field, Icon, Modal, Msg, cx, formData } from './ui';

const NAV = [['/', 'Home', 'home'], ['/earn', 'Earn Points', 'coins'], ['/offerwalls', 'Offerwalls', 'list'], ['/cashout', 'Rewards Shop', 'cart'], ['/leaderboard', 'Leaderboard', 'trophy'], ['/help', 'Help & Support', 'help'], ['/chat', 'Live Chat', 'chat']];
const MNAV = [['/', 'Home', 'home'], ['/earn', 'Earn', 'coins'], ['/cashout', 'Shop', 'cart'], ['/chat', 'Chat', 'chat'], ['/account', 'Account', 'user']];

function active(path, href) { return href === '/' ? path === '/' : path === href || path.startsWith(href + '/'); }

export default function SiteShell({ children }) {
  const path = usePathname();
  const { stats } = useApp();
  const ev = stats && stats.event && stats.event.on;
  return (
    <div className="pb-20 md:pb-0">
      <div className="mx-auto max-w-[1100px] px-2.5 md:px-4">
        <Header />
        <nav className="hidden overflow-hidden rounded-t-xl border border-[#2f5c8a] bg-gradient-to-b from-[#24507c] to-[#1b416a] shadow-[inset_0_1px_0_rgb(255_255_255/.15)] md:block">
          <div className="no-scrollbar flex gap-0.5 overflow-x-auto p-1.5">
            {NAV.map(([h, label, ic]) => (
              <Link key={h} href={h} className={cx('flex flex-none items-center gap-2 rounded-lg px-3.5 py-2 text-[13.5px] font-semibold transition',
                active(path, h) ? 'bg-gradient-to-b from-[#4f9be0] to-[#2f78c2] !text-white shadow-[inset_0_1px_0_rgb(255_255_255/.3),0_2px_8px_rgb(20_90_170/.45)]' : '!text-soft hover:bg-white/5 hover:!text-white')}>
                <Icon name={ic} className={cx('h-[17px] w-[17px]', active(path, h) ? 'text-white' : 'text-[#7fbfee]')} />{label}
              </Link>
            ))}
            {ev && (
              <Link href="/event" title={stats.event.name} className={cx('ml-1 flex flex-none items-center gap-2 rounded-lg border px-3.5 py-2 text-[13.5px] font-semibold',
                active(path, '/event') ? 'border-gold bg-gold/30 !text-[#fff2c4]' : 'border-gold/55 bg-gold/10 !text-[#ffd76a] hover:bg-gold/20')}>
                <Icon name="spark" className="h-[17px] w-[17px] text-gold" />Event<span className="rounded-md bg-gold px-1.5 text-[9.5px] font-extrabold tracking-wide text-[#3b2a00]">NEW</span>
              </Link>
            )}
          </div>
        </nav>
        <PayoutStrip />
        <main className="rounded-b-xl border border-t-0 border-[#2f5c8a] bg-gradient-to-b from-[#1a3a5f] to-[#163352] px-3 py-4 shadow-[0_16px_40px_rgb(0_0_0/.4)] md:px-5 md:py-5">{children}</main>
        <Footer />
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-[#3a6a9b] bg-gradient-to-b from-[#244d78] to-[#163656] pb-[env(safe-area-inset-bottom)] md:hidden">
        {MNAV.concat(ev ? [['/event', 'Event', 'spark']] : []).map(([h, label, ic]) => (
          <Link key={h} href={h} className={cx('flex flex-1 flex-col items-center gap-0.5 py-2 text-[10.5px] font-bold uppercase', h === '/event' ? '!text-gold' : active(path, h) ? '!text-sky' : '!text-soft')}>
            <Icon name={ic} className="h-5 w-5" />{label}
          </Link>
        ))}
      </nav>
      <AuthModal />
    </div>
  );
}

function Header() {
  const { user, cpd, openAuth, logout, ready } = useApp();
  const [menu, setMenu] = useState(false), [bell, setBell] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) { setMenu(false); setBell(null); } };
    document.addEventListener('click', close); return () => document.removeEventListener('click', close);
  }, []);
  async function openBell() { if (bell) return setBell(null); setMenu(false); setBell([]); try { setBell(await api('notifications')); } catch (e) { setBell([]); } }
  return (
    <header className="flex items-center justify-between gap-3 py-2.5 md:py-4" ref={ref}>
      <Link href="/" className="flex-none"><img src="/images/logo-cb.png" alt="CashBlitz" className="h-[30px] w-auto drop-shadow-[0_3px_8px_rgb(0_0_0/.4)] md:h-[56px]" /></Link>
      {!ready ? <span /> : user ? (
        <div className="relative flex items-center gap-2">
          <Link href="/cashout" className="flex h-8 items-center gap-1.5 rounded-full border border-[#3a6a9b] bg-gradient-to-b from-[#24496f] to-[#1a3a5c] px-3 !text-white md:h-10 md:px-3.5" title="Your balance">
            <span className="text-gold">★</span><b className="text-[13px] md:text-[15px]">{fmt.c(user.balance)}</b><span className="hidden text-[12.5px] text-muted md:inline">pts</span>
            <span className="ml-1 hidden border-l border-[#3a6a9b] pl-2.5 text-sm font-bold text-money md:inline">{fmt.usd(user.balance, cpd)}</span>
          </Link>
          <button type="button" onClick={openBell} aria-label="Notifications" className="flex h-8 w-8 items-center justify-center rounded-full border border-[#3a6a9b] bg-gradient-to-b from-[#24496f] to-[#1a3a5c] text-white md:h-10 md:w-10"><Icon name="bell" className="h-4 w-4 md:h-[18px] md:w-[18px]" /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); setBell(null); setMenu(!menu); }} className="flex h-8 items-center gap-2 rounded-full border border-[#3a6a9b] bg-gradient-to-b from-[#24496f] to-[#1a3a5c] p-0 text-white md:h-10 md:pl-1 md:pr-2">
            <img src={avatar(user.username)} alt="" className="h-[30px] w-[30px] rounded-full md:h-8 md:w-8" /><span className="hidden max-w-[120px] truncate text-sm font-semibold md:inline">{user.username}</span>
            <svg viewBox="0 0 24 24" className="hidden h-4 w-4 fill-muted md:block"><path d="M7 10l5 5 5-5z" /></svg>
          </button>
          {menu && (
            <div className="absolute right-0 top-11 z-50 w-56 rounded-xl border border-[#3a6a9b] bg-[#18375a] p-1.5 shadow-2xl md:top-12" onClick={() => setMenu(false)}>
              <div className="mb-1 border-b border-line px-2.5 pb-2.5 pt-1.5"><b className="block text-white">{user.username}</b><small className="text-muted">Level {user.level}{user.role === 'admin' ? ' · Admin' : ''}</small></div>
              {[['/dashboard', 'Dashboard', 'home'], ['/account', 'My Account', 'user'], ['/cashout', 'Cash Out', 'wallet']].concat(user.role === 'admin' ? [['/admin', 'Admin Panel', 'shield']] : []).map(([h, l, ic]) => (
                <Link key={h} href={h} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] !text-soft hover:bg-white/5 hover:!text-white"><Icon name={ic} className="h-4 w-4 text-[#7fbfee]" />{l}</Link>
              ))}
              <button type="button" onClick={logout} className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-line px-2.5 py-2 text-left text-[13.5px] text-[#ff9a8f] hover:bg-white/5"><Icon name="out" className="h-4 w-4" />Log out</button>
            </div>
          )}
          {bell && (
            <div className="absolute right-0 top-11 z-50 max-h-[60vh] w-[min(320px,90vw)] overflow-y-auto rounded-xl border border-[#3a6a9b] bg-[#18375a] p-2 shadow-2xl md:top-12">
              {bell.length ? bell.map((n, i) => <div key={i} className="border-b border-line/60 px-2 py-2 last:border-0"><b className="text-[13px] text-white">{n.title}</b><p className="text-[12.5px] text-muted">{n.text}</p><small className="text-[11px] text-muted/70">{fmt.ago(n.date)}</small></div>) : <p className="p-3 text-sm text-muted">No notifications yet.</p>}
            </div>
          )}
        </div>
      ) : (
        <div className="flex gap-2">
          <Button kind="blue" size="sm" onClick={() => openAuth('login')}>Login</Button>
          <Button kind="green" size="sm" onClick={() => openAuth('join')}>Register Free</Button>
        </div>
      )}
    </header>
  );
}

function PayoutStrip() {
  const { stats } = useApp();
  const list = (stats && stats.withdrawals) || [];
  return (
    <div className="flex items-center gap-3 border-x border-b border-t border-[#2a5480] bg-[#142f4f] px-2.5 py-2 max-md:rounded-t-xl md:border-t-0 md:px-4">
      <b className="flex flex-none items-center gap-2 text-[13px] text-soft"><i className="live-dot h-2 w-2 rounded-full bg-green-500" /><span className="hidden md:inline">Recent payouts</span></b>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {list.length ? list.slice(0, 8).map((w, i) => (
          <span key={i} title={w.rewardName} className="flex flex-none items-center gap-2 rounded-full border border-[#2f5b88] bg-[#1b3d62] py-1 pl-1.5 pr-1 text-[12.5px] text-[#d9e7f4]">
            <img src={payIcon(w.rewardName)} alt="" className="h-4 w-4 rounded" />{w.username}
            <em className="rounded-full border border-green-500/50 bg-green-500/15 px-2 py-px text-[12px] font-bold not-italic text-money">${Number(w.usd).toFixed(2)}</em>
          </span>
        )) : <span className="text-[12.5px] text-muted">No payouts yet — be the first!</span>}
      </div>
    </div>
  );
}

function Footer() {
  const y = new Date().getFullYear();
  return (
    <footer className="py-5 text-center text-[12.5px] text-muted">
      © 2010 - {y} CashBlitz • <Link href="/help/terms">Terms</Link> • <Link href="/help/privacy">Privacy</Link> • <Link href="/help/support">Support</Link> • <Link href="/proof">Payout Proofs</Link> • All Rights Reserved
    </footer>
  );
}

function AuthModal() {
  const { auth, openAuth, login, stats } = useApp();
  const router = useRouter();
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  if (!auth) return null;
  const join = auth === 'join';
  async function submit(e) {
    e.preventDefault(); setMsg('');
    const d = formData(e.currentTarget);
    if (join && d.password !== d.password2) return setMsg('Passwords don\'t match.');
    if (join && !d.agree) return setMsg('Please accept the Terms.');
    setBusy(true);
    try {
      let ref = ''; try { ref = localStorage.getItem('cb_ref') || ''; } catch (x) {}
      const r = join ? await api('register', { username: d.username, email: d.email, password: d.password, ref }) : await api('login', { username: d.username, password: d.password });
      await login(r.token); openAuth(null); router.push('/dashboard');
    } catch (x) { setMsg(x.message); } finally { setBusy(false); }
  }
  return (
    <Modal open title={join ? 'Create your free account' : 'Welcome back'} onClose={() => openAuth(null)}>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#0f2741] p-1">
        {[['login', 'Login'], ['join', 'Register']].map(([k, l]) => <button key={k} type="button" onClick={() => { setMsg(''); openAuth(k); }} className={cx('rounded-lg py-2 text-sm font-bold', auth === k ? 'bg-brand text-white' : 'text-muted hover:text-white')}>{l}</button>)}
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3" key={auth}>
        <Field label={join ? 'Username' : 'Username or email'}><input name="username" required maxLength={60} autoComplete="username" /></Field>
        {join && <Field label="Email"><input name="email" type="email" required autoComplete="email" /></Field>}
        <Field label="Password"><input name="password" type="password" required minLength={join ? 6 : 1} autoComplete={join ? 'new-password' : 'current-password'} /></Field>
        {join && <Field label="Confirm password"><input name="password2" type="password" required autoComplete="new-password" /></Field>}
        {join && <label className="flex items-center gap-2 text-[13px] text-soft"><input type="checkbox" name="agree" /> I am 16+ and accept the <Link href="/help/terms" target="_blank">Terms</Link></label>}
        <Msg text={msg} />
        <Button kind={join ? 'green' : 'blue'} size="lg" busy={busy} type="submit">{join ? 'Join & get ' + (stats ? fmt.usd(stats.signupBonus, stats.coinsPerDollar) : '') + ' bonus' : 'Login'}</Button>
      </form>
    </Modal>
  );
}
