'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useApp } from './AppProvider';
import { api, avatar, fmt, payIcon } from '@/lib/client';
import { Button, Field, Icon, Modal, Msg, cx, formData } from './ui';
import ChatPanel from './ChatPanel';

const NAV = [['/', 'Home', 'home'], ['/earn', 'Earn Points', 'coins'], ['/offerwalls', 'Offerwalls', 'list'], ['/cashout', 'Rewards Shop', 'cart'], ['/leaderboard', 'Leaderboard', 'trophy'], ['/help', 'Help & Support', 'help']];


function active(path, href) { return href === '/' ? path === '/' : path === href || path.startsWith(href + '/'); }

export default function SiteShell({ children }) {
  const path = usePathname();
  const { stats, chat, setChat } = useApp();
  const ev = stats && stats.event && stats.event.on;
  return (
    <div className="pb-20 md:pb-0">
      <div className="mx-auto max-w-[1100px] px-2.5 md:px-4">
        <Header />
        <nav className="hidden overflow-hidden rounded-t-xl border border-b-0 border-white/10 bg-[#19191b]/80 md:block">
          <div className="no-scrollbar flex gap-1 overflow-x-auto px-2 py-1.5">
            {NAV.map(([h, label, ic]) => (
              <Link key={h} href={h} className={cx('flex flex-none items-center gap-2 rounded-lg px-3 py-2 text-[13.5px] font-medium transition',
                active(path, h) ? 'bg-white/10 !text-white' : '!text-muted hover:bg-white/5 hover:!text-white')}>
                <Icon name={ic} className={cx('h-4 w-4', active(path, h) ? 'text-sky' : 'text-muted/80')} />{label}
              </Link>
            ))}
            <button type="button" onClick={() => setChat(!chat)} className={cx('flex flex-none items-center gap-2 rounded-lg px-3 py-2 text-[13.5px] font-medium transition', chat ? 'bg-white/10 text-white' : 'text-muted hover:bg-white/5 hover:text-white')}>
              <Icon name="chat" className={cx('h-4 w-4', chat ? 'text-sky' : 'text-muted/80')} />Live Chat
            </button>
            {ev && (
              <Link href="/event" title={stats.event.name} className={cx('ml-1 flex flex-none items-center gap-2 rounded-lg border px-3.5 py-2 text-[13.5px] font-semibold',
                active(path, '/event') ? 'border-gold bg-gold/30 !text-[#fff2c4]' : 'border-gold/55 bg-gold/10 !text-[#ffd76a] hover:bg-gold/20')}>
                <Icon name="spark" className="h-[17px] w-[17px] text-gold" />Event<span className="rounded-md bg-gold px-1.5 text-[9.5px] font-extrabold tracking-wide text-[#3b2a00]">NEW</span>
              </Link>
            )}
          </div>
        </nav>
        <PayoutStrip />
        <main className="rounded-b-xl border border-t-0 border-white/10 bg-[#1c1c1e]/80 px-3 py-4 shadow-[0_16px_40px_rgb(0_0_0/.3)] md:px-5 md:py-5">{children}</main>
        <Footer />
      </div>
      <MobileNav ev={ev} />
      <AuthModal />
      <ChatPanel />
    </div>
  );
}

/** Phone bottom bar: Earn · Rewards · (Cash out) · Chat · Leaders/Event */
function MobileNav({ ev }) {
  const path = usePathname();
  const { chat, setChat } = useApp();
  const tab = (key, label, ic, on, extra) => (
    <span className="flex flex-col items-center gap-1">
      <span className={cx('flex h-8 w-14 items-center justify-center rounded-full transition', on ? (extra || 'bg-white text-[#151517]') : '')}><Icon name={ic} className="h-[19px] w-[19px]" /></span>
      <span className={cx('text-[11px] font-semibold', on ? 'text-white' : '')}>{label}</span>
    </span>
  );
  const item = 'flex flex-1 justify-center pt-2 pb-1.5 !text-muted';
  const L = (h, label, ic) => { const on = !chat && active(path, h); return <Link key={h} href={h} onClick={() => setChat(false)} className={item}>{tab(h, label, ic, on)}</Link>; };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[96] flex items-end border-t border-white/10 bg-[#151517]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {L('/earn', 'Earn', 'coins')}
      {L('/daily', 'Rewards', 'gift')}
      <Link href="/cashout" onClick={() => setChat(false)} className="flex flex-1 flex-col items-center pb-1.5 !text-muted">
        <span className={cx('-mt-6 mb-1 flex h-[52px] w-[52px] items-center justify-center rounded-full border-4 border-[#151517] bg-gradient-to-b from-[#ffd451] to-[#f0a513] shadow-[0_6px_18px_rgb(240_165_19/.45)]', !chat && active(path, '/cashout') && 'ring-2 ring-white/70')}>
          <Icon name="wallet" className="h-6 w-6 text-[#3b2a00]" />
        </span>
        <span className={cx('text-[11px] font-semibold', !chat && active(path, '/cashout') && 'text-white')}>Cash out</span>
      </Link>
      <button type="button" onClick={() => setChat(!chat)} className={item}>{tab('chat', 'Chat', 'chat', chat)}</button>
      {ev ? <Link href="/event" onClick={() => setChat(false)} className={cx(item, '!text-gold')}>{tab('/event', 'Event', 'spark', !chat && active(path, '/event'), 'bg-gold text-[#3b2a00]')}</Link> : L('/leaderboard', 'Leaders', 'trophy')}
    </nav>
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
    <header className="flex items-center justify-between gap-3 py-2.5 md:py-3.5" ref={ref}>
      <Link href="/" className="flex-none"><img src="/images/logo-cb.png" alt="CashBlitz" className="h-[28px] w-auto md:h-[44px]" /></Link>
      {!ready ? <span /> : user ? (
        <div className="relative flex items-center gap-2">
          <Link href="/cashout" className="flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 px-3 !text-white md:h-9 md:px-3" title="Your balance">
            <span className="text-gold">★</span><b className="text-[13px] md:text-[14px]">{fmt.c(user.balance)}</b><span className="hidden text-[12.5px] text-muted md:inline">pts</span>
            <span className="ml-1 hidden border-l border-white/10 pl-2.5 text-[13px] font-semibold text-money md:inline">{fmt.usd(user.balance, cpd)}</span>
          </Link>
          <button type="button" onClick={openBell} aria-label="Notifications" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-soft md:h-9 md:w-9"><Icon name="bell" className="h-4 w-4 md:h-[18px] md:w-[18px]" /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); setBell(null); setMenu(!menu); }} className="flex h-8 items-center gap-2 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 p-0 text-white md:h-9 md:pl-1 md:pr-2">
            <img src={avatar(user.username)} alt="" className="h-[30px] w-[30px] rounded-full md:h-7 md:w-7" /><span className="hidden max-w-[120px] truncate text-[13.5px] font-medium md:inline">{user.username}</span>
            <svg viewBox="0 0 24 24" className="hidden h-4 w-4 fill-muted md:block"><path d="M7 10l5 5 5-5z" /></svg>
          </button>
          {menu && (
            <div className="absolute right-0 top-11 z-50 w-56 rounded-xl border border-white/10 bg-[#1e1e20] p-1.5 shadow-2xl md:top-12" onClick={() => setMenu(false)}>
              <div className="mb-1 border-b border-line px-2.5 pb-2.5 pt-1.5"><b className="block text-white">{user.username}</b><small className="text-muted">Level {user.level}{user.role === 'admin' ? ' · Admin' : ''}</small></div>
              {[['/dashboard', 'Dashboard', 'home'], ['/account', 'My Account', 'user'], ['/cashout', 'Cash Out', 'wallet'], ['/help', 'Help & Support', 'help']].concat(user.role === 'admin' ? [['/admin', 'Admin Panel', 'shield']] : []).map(([h, l, ic]) => (
                <Link key={h} href={h} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] !text-soft hover:bg-white/5 hover:!text-white"><Icon name={ic} className="h-4 w-4 text-[#7fbfee]" />{l}</Link>
              ))}
              <button type="button" onClick={logout} className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-line px-2.5 py-2 text-left text-[13.5px] text-[#ff9a8f] hover:bg-white/5"><Icon name="out" className="h-4 w-4" />Log out</button>
            </div>
          )}
          {bell && (
            <div className="absolute right-0 top-11 z-50 max-h-[60vh] w-[min(320px,90vw)] overflow-y-auto rounded-xl border border-white/10 bg-[#1e1e20] p-2 shadow-2xl md:top-12">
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
    <div className="flex items-center gap-3 border-x border-b border-t border-white/10 bg-[#18181a]/70 px-3 py-1.5 max-md:rounded-t-xl md:border-t md:px-4">
      <span className="flex flex-none items-center gap-1.5 text-[12px] text-muted"><i className="live-dot h-1.5 w-1.5 rounded-full bg-green-500" /><span className="hidden md:inline">Recent payouts</span></span>
      <div className="no-scrollbar flex gap-4 overflow-x-auto">
        {list.length ? list.slice(0, 8).map((w, i) => (
          <span key={i} title={w.rewardName} className="flex flex-none items-center gap-1.5 text-[12.5px] text-soft">
            <img src={payIcon(w.rewardName)} alt="" className="h-3.5 w-3.5 rounded-sm opacity-80" />{w.username}
            <b className="font-semibold text-money">${Number(w.usd).toFixed(2)}</b>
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
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#151517] p-1">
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
