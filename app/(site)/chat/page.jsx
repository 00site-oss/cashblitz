'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Button, Loading, Msg, Panel } from '@/components/ui';
import { api, avatar, fmt } from '@/lib/client';

export default function Chat() {
  const { user } = useApp();
  const [list, setList] = useState(null), [text, setText] = useState(''), [err, setErr] = useState('');
  useEffect(() => {
    const load = () => api('chatList').then(setList).catch((e) => setErr(e.message));
    load(); const t = setInterval(() => { if (!document.hidden) load(); }, 15000); return () => clearInterval(t);
  }, []);
  async function send(e) {
    e.preventDefault(); if (!text.trim()) return; setErr('');
    try { setList(await api('chatSend', { message: text })); setText(''); } catch (x) { setErr(x.message); }
  }
  return (
    <Panel pad={false} title="Live Chat">
      <div className="border-b border-line p-3">
        {user ? <form onSubmit={send} className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="Share a tip, ask a question..." /><Button kind="green" type="submit">Send</Button></form>
          : <p className="text-[13.5px] text-muted">Log in to chat. Be friendly — no begging, spam or referral links.</p>}
        {err && <div className="mt-2"><Msg text={err} /></div>}
      </div>
      {!list ? <Loading /> : list.length ? (
        <div className="flex max-h-[65vh] flex-col overflow-y-auto">
          {list.slice().reverse().map((m, i) => (
            <div key={m.id || i} className="flex gap-3 border-b border-line/50 px-4 py-2.5 last:border-0">
              <img src={avatar(m.username)} alt="" className="h-8 w-8 flex-none rounded-full" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[13px]"><b className="text-white">{m.username}</b>
                  {m.admin ? <span className="rounded bg-red-500/80 px-1.5 text-[10.5px] font-bold text-white">Admin</span> : m.level ? <span className="rounded bg-brand px-1.5 text-[10.5px] font-bold text-white">Lv {m.level}</span> : null}
                  <span className="text-[11.5px] text-muted">{fmt.ago(m.date)}</span></div>
                <p className="break-words text-[14px]">{m.message}</p>
              </div>
            </div>
          ))}
        </div>
      ) : <p className="p-4 text-muted">No messages yet. Start the conversation!</p>}
    </Panel>
  );
}
