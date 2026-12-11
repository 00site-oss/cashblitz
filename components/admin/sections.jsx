'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { aapi, settingsMap, useAdmin, useLoad } from './AdminShell';
import { PayRef } from '../member';
import { Badge, Button, ErrorBox, Field, Loading, Modal, Msg, Panel, Table, Tabs, formData } from '../ui';
import { fmt } from '@/lib/client';

const err = (e) => alert(e.message || e);
const Coin = ({ v }) => <span className={v < 0 ? 'text-red-300' : 'text-money'}>{v > 0 ? '+' : ''}{fmt.c(v)}</span>;

/* ---------- user details modal (shared) ---------- */
export function UserLink({ name, id }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" className="font-bold text-sky hover:text-white" onClick={() => setOpen(true)}>{name}</button>{open && <UserModal id={id} onClose={() => setOpen(false)} />}</>;
}
export function UserModal({ id, onClose, onSaved }) {
  const { cpd } = useAdmin();
  const [d, setD] = useState(null), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false), [fkey, setFkey] = useState(0);
  useEffect(() => { aapi('adminUser', { userId: id }).then(setD).catch((e) => { err(e); onClose(); }); }, [id]); // eslint-disable-line
  async function save(e) {
    e.preventDefault(); const f = formData(e.currentTarget);
    if (Number(f.amount) && !confirm('Adjust ' + f.amount + ' coins for ' + d.user.username + '?')) return;
    setBusy(true); setMsg(null);
    try { setD(await aapi('adminUpdateUser', { ...f, userId: id })); setFkey((k) => k + 1); setMsg({ k: 'ok', t: 'Saved.' }); onSaved && onSaved(); } catch (x) { setMsg({ k: 'err', t: x.message }); } finally { setBusy(false); }
  }
  const u = d && d.user, t = d && d.totals;
  const KV = ({ k, v }) => <div className="flex justify-between gap-3 border-b border-line/60 py-1.5 text-[13.5px] last:border-0"><span className="text-muted">{k}</span><b className="text-right text-white">{v}</b></div>;
  return (
    <Modal open wide title={u ? <span className="flex items-center gap-2">{u.username} <Badge s={u.role === 'admin' ? 'Open' : 'off'}>{u.role === 'admin' ? 'Owner' : 'Lv ' + u.level}</Badge> <Badge s={u.status} /></span> : 'Loading…'} onClose={onClose}>
      {!d ? <Loading /> : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>{[['User ID', <span key="i" className="mono select-all">{u.id}</span>], ['Email', u.email], ['Joined', fmt.dt(u.joined)], ['Last seen', fmt.dt(u.lastLogin)], ['Referred by', u.referrer || '—'], ['Balance', fmt.c(u.balance) + ' (' + fmt.usd(u.balance, cpd) + ')'], ['Lifetime', fmt.c(u.lifetime)]].map(([k, v]) => <KV key={k} k={k} v={v} />)}</div>
            <div>{[['Offers', t.offer], ['Faucet', t.faucet], ['Promo', t.promo], ['Referral', t.referral], ['Chargebacks', t.chargeback], ['Withdrawn', t.withdrawn]].map(([k, v]) => <KV key={k} k={k} v={fmt.c(v)} />)}<KV k="Referrals" v={d.referrals.length} /></div>
          </div>
          <form key={fkey} onSubmit={save} className="flex flex-col gap-3 rounded-xl border border-line bg-black/15 p-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Status"><select name="status" defaultValue={u.status}>{['active', 'flagged', 'muted', 'banned'].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Role"><select name="role" defaultValue={u.role}>{['member', 'admin'].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Level (blank = automatic)"><input type="number" name="levelOverride" min="1" max="100" defaultValue={u.levelOverride || ''} placeholder={'auto: ' + u.level} /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Adjust coins (+/−)"><input type="number" name="amount" step="any" placeholder="e.g. 500 or -200" /></Field>
              <Field label="Reason"><input name="reason" placeholder="shown to member" /></Field>
            </div>
            <Field label="Private admin note"><textarea name="note" rows={2} defaultValue={u.note} /></Field>
            <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="resetFaucet" /> Reset faucet timer</label>
            <div className="flex items-center gap-3"><Button kind="green" type="submit" busy={busy}>Save</Button>{msg && <Msg kind={msg.k} text={msg.t} />}</div>
          </form>
          <Panel pad={false} title="Transactions (latest 60)"><Table head={['Date', 'Type', 'Description', 'Coins', 'Status']} rows={d.tx.map((x) => [fmt.dt(x.date), x.type, x.description, <Coin key="c" v={x.amount} />, <Badge key="b" s={x.status} />])} /></Panel>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel pad={false} title="Withdrawals"><Table head={['Date', 'Reward', 'Coins', 'Status']} rows={d.withdrawals.map((w) => [fmt.date(w.requested), w.rewardName, fmt.c(w.coins), <Badge key="b" s={w.status} />])} /></Panel>
            <Panel pad={false} title="Referrals"><Table head={['User', 'Lifetime', 'Status']} rows={d.referrals.map((r) => [r.username, fmt.c(r.lifetime), <Badge key="b" s={r.status} />])} /></Panel>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ---------- members ---------- */
export function Users() {
  const [q, setQ] = useState({ q: '', status: '' }), [list, setList] = useState(null), [e, setE] = useState(''), [open, setOpen] = useState(null);
  const load = (p = q) => aapi('adminUsers', p).then(setList).catch((x) => setE(x.message));
  useEffect(() => { load(); }, []); // eslint-disable-line
  return (
    <Panel pad={false} title="Members" right={
      <form className="flex gap-2" onSubmit={(ev) => { ev.preventDefault(); load(); }}>
        <input value={q.q} onChange={(ev) => setQ({ ...q, q: ev.target.value })} placeholder="username, email or ID" className="!w-[200px] !py-1.5" />
        <select value={q.status} onChange={(ev) => { const n = { ...q, status: ev.target.value }; setQ(n); load(n); }} className="!w-[110px] !py-1.5">{[['', 'All'], ['active', 'active'], ['flagged', 'flagged'], ['muted', 'muted'], ['banned', 'banned'], ['admin', 'admin']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <Button size="sm" kind="gold" type="submit">Search</Button>
      </form>}>
      {e ? <div className="p-4"><ErrorBox error={e} /></div> : !list ? <Loading /> : (
        <Table head={['User', 'Email', 'Level', 'Balance', 'Lifetime', 'Status', 'Referrer', 'Joined', 'Last seen']} empty="No users found."
          rows={list.map((u) => [<button key="u" type="button" className="font-bold text-sky hover:text-white" onClick={() => setOpen(u.id)}>{u.username}{u.role === 'admin' && ' ★'}</button>, u.email, u.level, fmt.c(u.balance), fmt.c(u.lifetime), <Badge key="s" s={u.status} />, u.referrer || '—', fmt.date(u.joined), fmt.ago(u.lastLogin)])} />
      )}
      {open && <UserModal id={open} onClose={() => setOpen(null)} onSaved={() => load()} />}
    </Panel>
  );
}

/* ---------- tickets ---------- */
export function Tickets() {
  const { refresh } = useAdmin();
  const [l, load, e] = useLoad(() => aapi('adminTickets'));
  if (e) return <ErrorBox error={e} />;
  if (!l) return <Loading />;
  const set = (id, status) => aapi('adminSetTicket', { id, status }).then(() => { refresh(); load(); }).catch(err);
  return (
    <Panel pad={false} title="Support tickets">
      <Table head={['Date', 'From', 'Subject', 'Message', 'Status', '']} empty="No tickets."
        rows={l.map((k) => [fmt.dt(k.date), <span key="f">{k.name}<div className="text-[12px] text-muted">{k.email}</div></span>, k.subject, <div key="m" className="max-w-[340px] whitespace-pre-wrap">{k.message}</div>, <Badge key="s" s={k.status} />,
          <span key="a" className="flex gap-1.5 whitespace-nowrap"><a className="rounded-md bg-brand px-2.5 py-1 text-xs font-bold !text-white" href={'mailto:' + k.email + '?subject=' + encodeURIComponent('Re: ' + k.subject)}>Reply</a><Button size="sm" kind="ghost" onClick={() => set(k.id, k.status === 'Open' ? 'Closed' : 'Open')}>{k.status === 'Open' ? 'Close' : 'Reopen'}</Button></span>])} />
    </Panel>
  );
}

/* ---------- chat ---------- */
export function Chat() {
  const [l, load, e] = useLoad(() => aapi('chatList'));
  const [text, setText] = useState('');
  if (e) return <ErrorBox error={e} />;
  if (!l) return <Loading />;
  return (
    <>
      <Panel pad={false} title="Live chat (latest 40)">
        <Table head={['When', 'Member', 'Message', '']} empty="No messages."
          rows={l.slice().reverse().map((m) => [fmt.dt(m.date), <span key="u">{m.username} {m.admin ? <Badge s="Denied">Admin</Badge> : <span className="text-muted">Lv {m.level}</span>}</span>, m.message, <Button key="d" size="sm" kind="red" onClick={() => aapi('adminDeleteChat', { id: m.id }).then(load).catch(err)}>Delete</Button>])} />
        <form className="flex gap-2 border-t border-line p-3" onSubmit={(ev) => { ev.preventDefault(); aapi('chatSend', { message: text }).then(() => { setText(''); load(); }).catch(err); }}>
          <input value={text} onChange={(ev) => setText(ev.target.value)} maxLength={200} placeholder="Post as admin..." /><Button type="submit">Send</Button>
        </form>
      </Panel>
      <p className="text-[13px] text-muted">To mute or ban someone, open them in <Link href="/admin/users">Members</Link> and set Status to muted / banned. Settings → chat blocks brand-new accounts from chatting.</p>
    </>
  );
}

/* ---------- withdrawals (incl. NOWPayments "Pay" from this browser) ---------- */
async function myIp() { try { const r = await fetch('https://api.ipify.org?format=json'); return (await r.json()).ip; } catch (e) { return ''; } }
async function np(prep, method, path, body) {
  let r;
  try { r = await fetch(prep.base + path, { method, headers: { 'x-api-key': prep.apiKey, Authorization: 'Bearer ' + prep.jwt, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { throw new Error('Could not reach NOWPayments from this browser (check your internet / ad-blocker).'); }
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = { message: t }; }
  if (r.status >= 300) {
    const m = String(j.message || j.error || 'HTTP ' + r.status);
    if (/invalid ip/i.test(m)) { const ip = await myIp(); throw new Error('NOWPayments refused this device\'s IP address' + (ip ? ' (' + ip + ')' : '') + '.\n\nOpen NOWPayments → Settings → Whitelist IPs → Add ' + (ip || 'this IP') + ', then press Pay again.\n\nNothing was sent.'); }
    throw new Error('NOWPayments ' + method + ' ' + path + ' failed: HTTP ' + r.status + ' — ' + m + '\n\nNothing was recorded; the withdrawal is still Pending.');
  }
  return j;
}
async function sendFromBrowser(id) {
  const prep = await aapi('adminPreparePayout', { id });
  const res = await np(prep, 'POST', '/payout', { withdrawals: [{ address: prep.address, currency: prep.currency, amount: prep.amount }] });
  const pid = String(res.id || (res.withdrawals && res.withdrawals[0] && res.withdrawals[0].batch_withdrawal_id) || '');
  if (!pid) throw new Error('NOWPayments did not return a payout ID. Check your NOWPayments dashboard before trying again.');
  const rec = await aapi('adminRecordPayout', { id, payoutId: pid, currency: prep.currency, cryptoAmount: prep.amount, wantCode: true });
  const head = 'Payout created: ' + prep.amount + ' ' + prep.currency.toUpperCase() + ' to ' + prep.username + ' (payout ID ' + pid + ').';
  if (!rec.code) return head + '\n\nNo 2FA secret saved — approve it in your NOWPayments dashboard. The transaction hash appears after you press "Sync crypto payouts".';
  try { await np(prep, 'POST', '/payout/' + pid + '/verify', { verification_code: rec.code }); return head + '\n\nVerified with 2FA. The transaction hash appears in a minute or two — press "Sync crypto payouts".'; }
  catch (e) { return head + '\n\n2FA verify failed: ' + e.message + '\nApprove it in your NOWPayments dashboard within 1 hour.'; }
}
export async function syncFromBrowser() {
  const a = await aapi('adminPayoutAuth'); let n = 0;
  for (const w of a.list) {
    const r = await np(a, 'GET', '/payout/' + encodeURIComponent(w.payoutId));
    const items = r.withdrawals || (Array.isArray(r) ? r : [r]), it = items[0] || {};
    await aapi('adminRecordPayout', { id: w.id, status: it.status || r.status || '', hash: it.hash || r.hash || '' }); n++;
  }
  return n;
}
function guessCur(w) { const m = /\b(ltc|btc|doge|sol|eth|trx|bch|xrp|ton|usdc)\b/i.exec(w.reward + ' ' + w.rewardName); return m ? m[1].toLowerCase() : ''; }

export function Withdrawals() {
  const { refresh } = useAdmin();
  const [st, setSt] = useState('Pending'), [l, setL] = useState(null), [e, setE] = useState(''), [busy, setBusy] = useState('');
  const load = (s = st) => { setL(null); return aapi('adminWithdrawals', { status: s === 'All' ? '' : s }).then(setL).catch((x) => setE(x.message)); };
  useEffect(() => { load(st); }, [st]); // eslint-disable-line
  async function set(id, status, ask) {
    const note = ask ? prompt(ask, '') : ''; if (note === null) return;
    try { await aapi('adminSetWithdrawal', { id, status, note }); refresh(); load(); } catch (x) { err(x); }
  }
  async function payCrypto(w, cur) {
    if (!w.canSend) return alert('NOWPayments is not set up yet. Go to Crypto payouts, save your API key, email, password (and 2FA secret), then try again. Or use "Mark paid" if you sent it yourself.');
    if (!confirm('Send $' + Number(w.usd).toFixed(2) + ' in ' + cur.toUpperCase() + ' from your NOWPayments balance to:\n\n' + w.address + '\n\nCrypto payouts cannot be reversed. Send now?')) return;
    setBusy(w.id);
    try { alert(await sendFromBrowser(w.id)); refresh(); setSt('Processing'); } catch (x) { alert(x.message); } finally { setBusy(''); }
  }
  async function sendCard(w) {
    if (!confirm('Send this gift card now? Its value is taken from your Giftbit balance and the member gets the link right away.')) return;
    setBusy(w.id);
    try { await aapi('adminGiftbitSend', { id: w.id }); refresh(); setSt('Paid'); } catch (x) { alert(x.message); } finally { setBusy(''); }
  }
  async function sync() { setBusy('sync'); try { alert((await syncFromBrowser()) + ' payout(s) updated.'); load(); } catch (x) { alert(x.message); } finally { setBusy(''); } }
  function actions(w) {
    const cur = w.status === 'Pending' ? w.cryptoCur || guessCur(w) : '';
    const deny = <Button size="sm" kind="red" onClick={() => set(w.id, 'Denied', 'Reason (shown to member):')}>Deny</Button>;
    if (w.status === 'Pending' && w.gbBrand) return <><Button size="sm" kind="green" busy={busy === w.id} onClick={() => sendCard(w)}>Send card</Button>{deny}</>;
    if (cur) return <><Button size="sm" kind="green" busy={busy === w.id} onClick={() => payCrypto({ ...w, canSend: w.canSend == null ? true : w.canSend }, cur)}>Pay {cur.toUpperCase()}</Button><Button size="sm" kind="ghost" onClick={() => set(w.id, 'Paid', 'Optional note for the member (TX hash):')}>Mark paid</Button>{deny}</>;
    if (w.status === 'Pending' || w.status === 'Processing') return <><Button size="sm" kind="green" onClick={() => set(w.id, 'Paid', 'Optional note for the member (TX hash / gift card code). Leave blank to auto-attach a stock code:')}>{w.status === 'Processing' ? 'Mark paid' : 'Pay'}</Button>{deny}</>;
    return <Button size="sm" kind="ghost" onClick={() => confirm('Move back to Pending?') && set(w.id, 'Pending')}>Reopen</Button>;
  }
  return (
    <>
      <Panel pad={false} title={<span className="flex items-center gap-2">Withdrawals <Button size="sm" kind="ghost" busy={busy === 'sync'} onClick={sync}>Sync crypto payouts</Button></span>} right={<Tabs value={st} onChange={setSt} tabs={['Pending', 'Processing', 'Paid', 'Denied', 'All'].map((x) => [x, x])} />}>
        {e ? <div className="p-4"><ErrorBox error={e} /></div> : !l ? <Loading /> : (
          <Table head={['Requested', 'Member', 'Reward', 'Coins', 'Value', 'Send to', 'Member info', 'Status', '']} empty="Nothing here."
            rows={l.map((w) => [fmt.dt(w.requested), <UserLink key="u" name={w.username} id={w.userId} />, w.rewardName, fmt.c(w.coins), <b key="v" className="text-white">{fmt.money(w.usd)}</b>,
              <div key="s" className="max-w-[220px]"><span className="mono break-all text-[12px]">{w.address || '—'}</span><div>{w.txHash || w.status === 'Processing' ? <PayRef w={w} /> : w.note ? <span className="text-[12px] text-muted">{w.note}</span> : null}</div>{w.payoutId && <div className="text-[11.5px] text-muted">Payout ID {w.payoutId}</div>}</div>,
              <span key="i"><Badge s={w.userStatus} /> <span className="text-[12px] text-muted">life {fmt.c(w.userLifetime)}</span></span>, <Badge key="b" s={w.status} />, <span key="a" className="flex gap-1.5 whitespace-nowrap">{actions(w)}</span>])} />
        )}
      </Panel>
      <p className="text-[13px] leading-relaxed text-muted">Coins shown = total charged (value + fee). <b className="text-soft">Pay LTC / BTC / …</b> sends the coins from your NOWPayments balance straight to the member&apos;s wallet, from this browser (whitelist this device&apos;s IP in NOWPayments). <b className="text-soft">Mark paid</b> = you sent it yourself. <b className="text-soft">Send card</b> sends the gift card from your Giftbit balance. Deny = coins go back to the member. The member gets an email either way.</p>
    </>
  );
}

/* ---------- held offers ---------- */
export function Held() {
  const { refresh } = useAdmin();
  const [d, load, e] = useLoad(() => Promise.all([aapi('adminHeld'), aapi('adminSettings')]));
  if (e) return <ErrorBox error={e} />;
  if (!d) return <Loading />;
  const [l, s] = [d[0], settingsMap(d[1])];
  async function act(id, op) {
    const note = prompt(op === 'release' ? 'Release now — note (e.g. "proof in ticket"):' : 'Reject — reason (the member will not get these points):', ''); if (note === null) return;
    try { await aapi('adminHeldAction', { id, op, note }); refresh(); load(); } catch (x) { err(x); }
  }
  return (
    <>
      <Panel title="How holds work"><p className="text-[14px] text-muted">Any single offer worth more than <b className="text-white">{fmt.c(Number(s.holdOverPts) || 0)} points</b> waits <b className="text-white">{s.holdDays || 30} days</b> before it reaches the member&apos;s balance. If the member sends proof (e.g. in a support ticket), press <b className="text-white">Release now</b>. <b className="text-white">Reject</b> if it looks like fraud. Change the limits in <Link href="/admin/settings">Settings → Points &amp; rewards</Link>.</p></Panel>
      <Panel pad={false} title={'On hold (' + l.length + ')'}>
        <Table head={['Member', 'Offer', 'Points', 'Held since', 'Auto-release', '']} empty="Nothing on hold."
          rows={l.map((x) => { const days = Math.max(0, Math.ceil((x.releaseAt - Date.now()) / 86400000)); return [
            <span key="u"><b className="text-white">{x.username}</b>{x.status && x.status !== 'active' && <> <Badge s={x.status} /></>}<div className="text-[12px] text-muted">earned {fmt.c(x.lifetime)} pts total</div></span>,
            x.description, <b key="p" className="text-money">{fmt.c(x.amount)}</b>, fmt.date(x.date), <span key="r">{fmt.date(x.releaseAt)}<div className="text-[12px] text-muted">in {days} day{days === 1 ? '' : 's'}</div></span>,
            <span key="a" className="flex gap-1.5 whitespace-nowrap"><Button size="sm" kind="green" onClick={() => act(x.id, 'release')}>Release now</Button><Button size="sm" kind="red" onClick={() => act(x.id, 'reject')}>Reject</Button></span>]; })} />
      </Panel>
    </>
  );
}

/* ---------- promo codes ---------- */
const EMPTY_PROMO = { id: '', coins: '', maxUses: 100, expires: '', note: '', active: true };
export function Promos() {
  const [l, load, e] = useLoad(() => aapi('adminPromos'));
  const [f, setF] = useState(EMPTY_PROMO), [m, setM] = useState(''), [k, setK] = useState(0);
  if (e) return <ErrorBox error={e} />;
  if (!l) return <Loading />;
  async function save(ev) { ev.preventDefault(); setM(''); try { await aapi('adminSavePromo', { promo: formData(ev.currentTarget) }); setF(EMPTY_PROMO); setK(k + 1); load(); } catch (x) { setM(x.message); } }
  return (
    <>
      <Panel title="Add / edit promo code">
        <form key={k + f.id} onSubmit={save} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Code"><input name="id" required defaultValue={f.id} className="uppercase" /></Field>
            <Field label="Coins"><input type="number" name="coins" required step="any" defaultValue={f.coins} /></Field>
            <Field label="Max uses (0 = unlimited)"><input type="number" name="maxUses" defaultValue={f.maxUses} /></Field>
            <Field label="Expires (blank = never)"><input type="date" name="expires" defaultValue={f.expires} /></Field>
            <Field label="Note"><input name="note" defaultValue={f.note} /></Field>
            <label className="flex items-center gap-2 self-end pb-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={f.active} /> Active</label>
          </div>
          <Msg text={m} /><div><Button kind="green" type="submit">Save Code</Button></div>
        </form>
      </Panel>
      <Panel pad={false} title="Promo codes">
        <Table head={['Code', 'Coins', 'Used', 'Expires', 'Status', 'Note', '']}
          rows={l.map((c) => [<b key="c" className="mono text-white">{c.id}</b>, fmt.c(c.coins), c.uses + ' / ' + (c.maxUses || '∞'), c.expires || 'never', <Badge key="s" s={c.active ? 'on' : 'off'} />, c.note,
            <span key="a" className="flex gap-1.5"><Button size="sm" onClick={() => { setF(c); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</Button><Button size="sm" kind="red" onClick={() => confirm('Delete code ' + c.id + '?') && aapi('adminDeletePromo', { id: c.id }).then(load).catch(err)}>×</Button></span>])} />
      </Panel>
    </>
  );
}

/* ---------- contests ---------- */
export function Contests() {
  const [lb, load, e] = useLoad(() => aapi('adminLeaderboard'));
  if (e) return <ErrorBox error={e} />;
  if (!lb) return <Loading />;
  const rows = (s) => <Table head={['#', 'Member', 'Coins', 'Prize']} rows={s.rows.map((r) => [r.rank, <UserLink key="u" name={r.username} id={r.userId} />, fmt.c(r.coins), r.prize ? fmt.c(r.prize) : '—'])} />;
  return (
    <>
      <Msg kind="info" text="Prizes are set in Settings → Contests & chat. When a period ends, check the winners and press Pay — each period can only be paid once." />
      <div className="grid gap-4 xl:grid-cols-3">
        {['daily', 'weekly', 'monthly'].map((k) => { const d = lb[k], prev = d.previous; return (
          <Panel key={k} pad={false} title={k.toUpperCase()} right={<span className="text-[12px] text-muted">{d.prizes.length ? d.prizes.map(fmt.c).join(' / ') : 'no prizes'}</span>}>
            <div className="px-4 pt-3 text-[13px]"><b className="text-white">Current</b> <span className="text-muted">(ends {fmt.dt(d.current.end)})</span></div>{rows(d.current)}
            <div className="flex items-center gap-2 border-t border-line px-4 pt-3 text-[13px]"><b className="text-white">Previous</b> <span className="text-muted">{fmt.date(prev.start)}</span>
              {d.previousPaid ? <Badge s="Paid" /> : d.prizes.length && prev.rows.length ? <Button size="sm" kind="orange" onClick={() => confirm('Credit prizes to last period\'s ' + k + ' winners?') && aapi('adminPayLeaderboard', { period: k }).then(load).catch(err)}>Pay prizes</Button> : null}</div>
            {rows(prev)}
          </Panel>
        ); })}
      </div>
    </>
  );
}

/* ---------- postback log & admin logs ---------- */
export function Postbacks() {
  const [wall, setWall] = useState('');
  useEffect(() => { try { const w = new URLSearchParams(location.search).get('wall'); if (w) setWall(w); } catch (x) {} }, []);
  const [d, , e] = useLoad(() => Promise.all([aapi('adminWalls'), aapi('adminPostbacks', { wall })]), [wall]);
  if (e) return <ErrorBox error={e} />;
  if (!d) return <Loading />;
  return (
    <Panel pad={false} title="Postback Log" right={<select value={wall} onChange={(ev) => setWall(ev.target.value)} className="!w-[180px] !py-1.5"><option value="">All walls</option>{d[0].walls.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>}>
      <Table head={['Date', 'Wall', 'Member', 'TX ID', 'Coins', 'Rev $', 'Type', 'Result', 'Params']} empty="No postbacks yet."
        rows={d[1].map((p) => [<span key="d" className="whitespace-nowrap">{fmt.dt(p.date)}</span>, p.wall, p.username || '—', <span key="t" className="mono">{p.txid}</span>, p.amount, p.revenue, p.status,
          <span key="r" className={String(p.result).includes('ERROR') ? 'text-red-300' : 'text-money'}>{p.result}</span>, <details key="p"><summary className="cursor-pointer text-muted">show</summary><span className="mono break-all text-[12px]">{p.params}</span></details>])} />
    </Panel>
  );
}
export function Logs() {
  const [l, , e] = useLoad(() => aapi('adminLogs'));
  if (e) return <ErrorBox error={e} />;
  if (!l) return <Loading />;
  return <Panel pad={false} title="Admin logs"><Table head={['Date', 'Admin', 'Action', 'Details']} empty="No admin actions yet." rows={l.map((x) => [<span key="d" className="whitespace-nowrap">{fmt.dt(x.date)}</span>, x.admin, x.action, x.details])} /></Panel>;
}
