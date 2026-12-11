'use client';
import { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage } from '@/components/member';
import { Button, Msg, Panel } from '@/components/ui';
import { api, fmt } from '@/lib/client';

export default function Promo() { return <MemberPage title="Promo Codes"><Inner /></MemberPage>; }
function Inner() {
  const { setUser } = useApp();
  const [code, setCode] = useState(''), [m, setM] = useState(null), [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setM(null);
    try { const r = await api('redeemPromo', { code }); setUser(r.user); setCode(''); setM({ k: 'ok', t: '+' + fmt.c(r.coins) + ' points added!' }); } catch (x) { setM({ k: 'err', t: x.message }); } finally { setBusy(false); }
  }
  return (
    <Panel title="Promo Codes">
      <p className="mb-3 text-muted">Codes are posted in the chat, on our socials and during giveaways. Each code works once per account.</p>
      <form onSubmit={go} className="flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={24} placeholder="Enter promo code" required /><Button kind="gold" type="submit" busy={busy}>Redeem</Button></form>
      {m && <div className="mt-3"><Msg kind={m.k} text={m.t} /></div>}
    </Panel>
  );
}
