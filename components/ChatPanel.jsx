'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from './AppProvider';
import { api, avatar, fmt } from '@/lib/client';
import { Icon, cx } from './ui';

/** Live chat as a panel that slides in from the right. */
export default function ChatPanel() {
  const { chat, setChat, user, openAuth } = useApp();
  const [list, setList] = useState(null), [text, setText] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const box = useRef(null), stick = useRef(true);

  useEffect(() => {
    if (!chat) return;
    const load = () => api('chatList').then(setList).catch((e) => setErr(e.message));
    load(); const t = setInterval(() => { if (!document.hidden) load(); }, 10000);
    const esc = (e) => { if (e.key === 'Escape') setChat(false); };
    window.addEventListener('keydown', esc);
    return () => { clearInterval(t); window.removeEventListener('keydown', esc); };
  }, [chat, setChat]);
  useEffect(() => { const b = box.current; if (b && stick.current) b.scrollTop = b.scrollHeight; }, [list, chat]);

  async function send(e) {
    e.preventDefault(); if (!text.trim() || busy) return; setErr(''); setBusy(true);
    try { setList(await api('chatSend', { message: text })); setText(''); stick.current = true; } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const msgs = list || []; // oldest first, newest at the bottom
  return (
    <>
      <div onClick={() => setChat(false)} className={cx('fixed inset-0 z-[90] bg-black/40 transition-opacity md:hidden', chat ? 'opacity-100' : 'pointer-events-none opacity-0')} />
      <aside aria-hidden={!chat} className={cx('fixed bottom-[calc(66px+env(safe-area-inset-bottom))] right-0 top-0 z-[95] flex w-full md:bottom-0 flex-col border-l border-white/10 bg-[#151517]/97 shadow-[-20px_0_50px_rgb(0_0_0/.35)] backdrop-blur transition-transform duration-300 sm:w-[360px]', chat ? 'translate-x-0' : 'pointer-events-none translate-x-full')}>
        <header className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
          <i className="live-dot h-2 w-2 rounded-full bg-green-500" />
          <b className="flex-1 text-[15px] text-white">Live Chat</b>
          <button type="button" onClick={() => setChat(false)} aria-label="Close chat" className="rounded-lg p-1.5 text-muted hover:bg-white/10 hover:text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>
        <div ref={box} onScroll={(e) => { const b = e.currentTarget; stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60; }} className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-4">
          <div className="mt-auto" />
          {!list ? <p className="m-auto text-[13px] text-muted">Loading…</p> : !msgs.length ? <p className="m-auto text-[13px] text-muted">No messages yet. Say hi!</p> : msgs.map((m, i) => {
            const mine = user && m.username === user.username;
            return (
              <div key={m.id || i} className={cx('flex items-end gap-2', mine && 'flex-row-reverse')}>
                {!mine && <img src={avatar(m.username)} alt="" className="h-7 w-7 flex-none rounded-full" />}
                <div className={cx('max-w-[80%]', mine && 'items-end text-right')}>
                  {!mine && <div className="mb-0.5 flex items-center gap-1.5 px-1 text-[11.5px]"><b className="text-soft">{m.username}</b>{m.admin ? <span className="rounded bg-red-500/80 px-1 text-[9.5px] font-bold uppercase text-white">Admin</span> : m.level ? <span className="text-muted">Lv {m.level}</span> : null}</div>}
                  <p className={cx('inline-block break-words rounded-2xl px-3 py-2 text-left text-[14px] leading-snug', mine ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-white/[.07] text-[#e2edf8]')}>{m.message}</p>
                  <div className="mt-0.5 px-1 text-[10.5px] text-muted/80">{fmt.ago(m.date)}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="border-t border-white/10 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
          {err && <p className="mb-2 text-[12.5px] text-red-300">{err}</p>}
          {user ? (
            <form onSubmit={send} className="flex items-center gap-2">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="Type a message…" className="!rounded-full !bg-white/5 !py-2.5 !pl-4" />
              <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-2 disabled:opacity-40">
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12 2-12 2z" /></svg>
              </button>
            </form>
          ) : <button type="button" onClick={() => openAuth('login')} className="w-full rounded-full bg-white/5 py-2.5 text-[13.5px] font-semibold text-soft hover:bg-white/10">Log in to chat</button>}
          <p className="mt-2 text-center text-[11px] text-muted/70">Be friendly — no begging, spam or referral links.</p>
        </div>
      </aside>
    </>
  );
}
