'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { aapi, settingsMap, useLoad } from './AdminShell';
import { syncFromBrowser } from './sections';
import { Badge, Button, ErrorBox, Field, Loading, Msg, Panel, Table, formData } from '../ui';
import { fmt } from '@/lib/client';

const err = (e) => alert(e.message || e);
const YesNo = ({ name, value, yes = 'Yes', no = 'No' }) => <select name={name} defaultValue={value === 'true' ? 'true' : 'false'}><option value="true">{yes}</option><option value="false">{no}</option></select>;

/* ---------- rewards & gift card stock ---------- */
export function Rewards() {
  const [r, load, e] = useLoad(() => aapi('adminRewards'));
  const [edit, setEdit] = useState(null), [em, setEm] = useState(''), [cm, setCm] = useState('');
  const ref = useRef(null);
  if (e) return <ErrorBox error={e} />;
  if (!r) return <Loading />;
  const names = {}; r.rewards.forEach((x) => { names[x.id] = x.name; });
  const stock = {}; r.cards.forEach((c) => { if (c.status === 'Available') { const k = c.reward + ':' + c.coins; stock[k] = (stock[k] || 0) + 1; } });
  function open(x, isNew) { setEm(''); setEdit({ x: x || { id: '', name: '', category: 'crypto', minCoins: 500, feeCoins: 0, denoms: [], field: '', color: '#555555', active: true, sort: r.rewards.length + 1, logo: '', payCurrency: '' }, isNew }); setTimeout(() => ref.current && ref.current.scrollIntoView({ behavior: 'smooth' }), 50); }
  async function save(ev) { ev.preventDefault(); try { await aapi('adminSaveReward', { reward: formData(ev.currentTarget) }); setEdit(null); load(); } catch (x) { setEm(x.message); } }
  async function addCards(ev) { ev.preventDefault(); setCm(''); const f = ev.currentTarget; try { await aapi('adminAddCards', formData(f)); f.reset(); load(); } catch (x) { setCm(x.message); } }
  const x = edit && edit.x;
  return (
    <>
      <Panel pad={false} title="Rewards (withdrawal methods)" right={<Button size="sm" kind="green" onClick={() => open(null, true)}>+ Add reward</Button>}>
        <Table head={['ID', 'Name', 'Type', 'Min coins', 'Fee', 'Fixed amounts', 'Asks for', 'Status', '']}
          rows={r.rewards.map((w) => [<span key="i" className="mono">{w.id}</span>, <b key="n" style={{ color: w.color }}>{w.name}</b>, w.category, fmt.c(w.minCoins), fmt.c(w.feeCoins), w.denoms.map(fmt.c).join(', ') || '—', w.field || '—', <Badge key="s" s={w.active ? 'on' : 'off'} />,
            <span key="a" className="flex gap-1.5"><Button size="sm" onClick={() => open(w, false)}>Edit</Button><Button size="sm" kind="red" onClick={() => confirm('Delete reward ' + w.id + '? (Turning it off is usually better.)') && aapi('adminDeleteReward', { id: w.id }).then(load).catch(err)}>×</Button></span>])} />
        {edit && (
          <form ref={ref} key={x.id + edit.isNew} onSubmit={save} className="flex flex-col gap-3 border-t border-gold/40 bg-gold/5 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="ID"><input name="id" defaultValue={x.id} readOnly={!edit.isNew} /></Field>
              <Field label="Name"><input name="name" defaultValue={x.name} /></Field>
              <Field label="Type"><select name="category" defaultValue={x.category}><option value="crypto">Crypto</option><option value="cash">Cash</option><option value="giftcard">Gift card</option></select></Field>
              <Field label="Min coins"><input type="number" name="minCoins" defaultValue={x.minCoins} /></Field>
              <Field label="Fee (coins, added on top)"><input type="number" name="feeCoins" defaultValue={x.feeCoins} /></Field>
              <Field label="Fixed amounts (blank = any)"><input name="denoms" defaultValue={x.denoms.join(',')} placeholder="5000,10000" /></Field>
              <Field label="Ask member for (blank = nothing)"><input name="field" defaultValue={x.field} placeholder="LTC wallet address" /></Field>
              <Field label="Color"><input name="color" defaultValue={x.color} /></Field>
              <Field label="Order"><input type="number" name="sort" defaultValue={x.sort} /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Logo image URL (optional)"><input name="logo" defaultValue={x.logo || ''} /></Field>
              <Field label="Instant payout coin (NOWPayments code: ltc, doge, sol, btc, usdttrc20 — blank = manual)"><input name="payCurrency" defaultValue={x.payCurrency || ''} /></Field>
            </div>
            <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={x.active} /> Active</label>
            <Msg text={em} />
            <div className="flex gap-2"><Button kind="green" type="submit">Save Reward</Button><Button kind="ghost" type="button" onClick={() => setEdit(null)}>Cancel</Button></div>
          </form>
        )}
      </Panel>
      <Panel pad={false} title="Gift card stock — add codes">
        <form onSubmit={addCards} className="flex flex-col gap-3 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Reward"><select name="reward">{r.rewards.filter((w) => w.category === 'giftcard').map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>
            <Field label="Card value in coins"><input type="number" name="coins" placeholder="e.g. 5000" required /></Field>
            <p className="self-end text-[12.5px] text-muted">Codes matching a request&apos;s reward + coins are delivered automatically.</p>
          </div>
          <Field label="Codes (one per line)"><textarea name="codes" rows={3} /></Field>
          <Msg text={cm} /><div><Button kind="green" type="submit">Add Codes</Button></div>
          <div className="flex flex-wrap gap-1.5 text-[13px]">In stock: {Object.keys(stock).length ? Object.keys(stock).map((k) => { const [a, b] = k.split(':'); return <span key={k} className="rounded-full border border-line px-2.5 py-0.5">{names[a] || a} {fmt.c(b)} × <b className="text-white">{stock[k]}</b></span>; }) : <span className="text-muted">nothing</span>}</div>
        </form>
        <Table head={['Added', 'Reward', 'Coins', 'Code', 'Status', 'Given to', '']} empty="No codes in stock."
          rows={r.cards.slice(0, 100).map((c) => [fmt.date(c.date), names[c.reward] || c.reward, fmt.c(c.coins), <span key="c" className="mono">{c.code}</span>, <Badge key="s" s={c.status} />, c.assignedTo || '—', <Button key="d" size="sm" kind="red" onClick={() => confirm('Delete this code?') && aapi('adminDeleteCard', { id: c.id }).then(load).catch(err)}>×</Button>])} />
      </Panel>
    </>
  );
}

/* ---------- crypto payouts (NOWPayments) ---------- */
export function Payouts() {
  const [check, setCheck] = useState(false);
  const [o, load, e] = useLoad(() => aapi('adminPayoutStatus', { check }), [check]);
  const [ip, setIp] = useState(''), [km, setKm] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { fetch('https://api.ipify.org?format=json').then((r) => r.json()).then((j) => setIp(j.ip)).catch(() => {}); }, []);
  if (e) return <ErrorBox error={e} />;
  if (!o) return <Loading />;
  const ready = o.keys.apiKey && o.keys.email && o.keys.password;
  const Key = ({ k, label, type = 'password' }) => <Field key={k} label={<>{label} <Badge s={o.keys[k] ? 'on' : 'off'}>{o.keys[k] ? 'saved' : 'not set'}</Badge></>}><input type={type} name={k} autoComplete="off" placeholder={o.keys[k] ? 'leave blank to keep' : 'paste here'} /></Field>;
  async function saveKeys(ev) { ev.preventDefault(); const f = ev.currentTarget; try { await aapi('adminSavePayoutKeys', formData(f)); f.reset(); setKm({ k: 'ok', t: 'Saved.' }); load(); } catch (x) { setKm({ k: 'err', t: x.message }); } }
  async function sync() { setBusy(true); try { alert((await syncFromBrowser()) + ' payout(s) updated.'); } catch (x) { alert(x.message); } finally { setBusy(false); } }
  return (
    <>
      <Panel title="Crypto payouts" right={<span className="flex flex-wrap gap-2 text-[12.5px] text-muted">Admin Pay button: <Badge s={ready ? 'on' : 'off'}>{ready ? 'READY' : 'KEYS MISSING'}</Badge> Automatic: <Badge s={o.on ? 'on' : 'off'}>{o.on ? 'ON' : 'OFF'}</Badge></span>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-black/15 p-3"><b className="text-white">{o.provider}</b><p className="text-[12.5px] text-muted">Automatic payouts for trusted members (Settings → Instant crypto payouts). Not needed for the admin Pay button.</p></div>
          <div className="rounded-xl border border-line bg-black/15 p-3"><b className="text-white">{o.sandbox ? 'Sandbox' : 'Live'}</b><p className="text-[12.5px] text-muted">NOWPayments server (Settings → Use NOWPayments test server)</p></div>
        </div>
        {o.steps ? <div className="mt-3">{o.steps.map((x, i) => <div key={i} className="flex gap-2 border-b border-line/60 py-1.5 text-[13.5px]"><b className={x.ok ? 'text-money' : 'text-red-300'}>{x.ok ? '✓' : '✗'}</b><span className="text-white">{x.name}</span><span className={x.ok ? 'text-muted' : 'text-red-300'}>{x.info}</span></div>)}</div> : o.error ? <div className="mt-3"><Msg text={o.error} /></div> : null}
        {o.balance && <div className="mt-3 text-[13.5px]"><b className="text-white">NOWPayments balance:</b> {Object.keys(o.balance).length ? Object.keys(o.balance).map((c) => { const v = o.balance[c]; return <span key={c} className="ml-2 rounded-full border border-line px-2 py-0.5">{c.toUpperCase()}: <b>{v && v.amount != null ? v.amount : String(v)}</b></span>; }) : <span className="text-muted">Empty balance.</span>}</div>}
        <div className="mt-3"><Msg kind="info" text={ip ? 'This device\'s IP: ' + ip + ' — add it in NOWPayments → Settings → Whitelist IPs. "Pay" buttons send from this device.' : 'Checking this device\'s IP…'} /></div>
        <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => (check ? load() : setCheck(true))}>Test connection &amp; show balance</Button><Button kind="ghost" busy={busy} onClick={sync}>Sync payouts now</Button><Link href="/admin/settings" className="rounded-[10px] border border-line px-4 py-2 text-sm font-bold !text-white hover:bg-white/5">Payout settings</Link></div>
      </Panel>
      <Panel title="NOWPayments keys" right={<span className="text-[12px] text-muted">stored in your database — never shown again</span>}>
        <form onSubmit={saveKeys} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">{Key({ k: "apiKey", label: "API key" })}{Key({ k: "twofa", label: "2FA secret (base32, from the authenticator setup)" })}{Key({ k: "email", label: "Account email", type: "email" })}{Key({ k: "password", label: "Account password" })}</div>
          {km && <Msg kind={km.k} text={km.t} />}<div><Button kind="green" type="submit">Save keys</Button></div>
        </form>
      </Panel>
      <Panel title="Setup checklist">
        <ol className="list-decimal space-y-1 pl-5 text-[13.5px] leading-relaxed">
          <li>Create a NOWPayments account, verify it and <b>top up</b> your balance with the coins you want to pay out.</li>
          <li>Dashboard → Settings → Payments: create an <b>API key</b>. Turn on <b>2FA with an authenticator app</b> and copy the secret (the text code next to the QR).</li>
          <li><b>Whitelist the IP of the device you run the admin panel on</b> (shown above). Admin &quot;Pay&quot; sends from your browser.</li>
          <li>Paste the keys above yourself, then press <b>Test connection</b>.</li>
          <li>Settings: set Provider = nowpayments and adjust the level and limits for automatic member payouts (these come from the server, so NOWPayments must allow its IP).</li>
          <li>Transaction hashes are fetched by the background job (/api/cron) or the Sync button.</li>
        </ol>
      </Panel>
    </>
  );
}

/* ---------- gift cards (Giftbit) ---------- */
export function Giftbit() {
  const [d, load, e] = useLoad(() => Promise.all([aapi('adminGiftbitStatus'), aapi('adminSettings')]));
  const [km, setKm] = useState(''), [sm, setSm] = useState(null);
  if (e) return <ErrorBox error={e} />;
  if (!d) return <Loading />;
  const o = d[0], st = settingsMap(d[1]);
  async function saveKey(ev) { ev.preventDefault(); setKm(''); try { await aapi('adminSaveGiftbitKey', { key: ev.currentTarget.key.value }); load(); } catch (x) { setKm(x.message); } }
  async function saveSet(ev) { ev.preventDefault(); try { await aapi('adminSaveSettings', { settings: formData(ev.currentTarget) }); setSm({ k: 'ok', t: 'Saved.' }); load(); } catch (x) { setSm({ k: 'err', t: x.message }); } }
  const I = ({ k, l }) => <Field key={k} label={l}><input name={k} defaultValue={st[k] == null ? '' : st[k]} /></Field>;
  return (
    <>
      <Panel title="Gift cards — Giftbit" right={<span className="flex gap-1.5"><Badge s={o.keySaved ? 'on' : 'off'}>{o.keySaved ? 'KEY SAVED' : 'NO KEY'}</Badge><Badge s={o.testbed ? 'Pending' : 'on'}>{o.testbed ? 'TESTBED' : 'LIVE'}</Badge></span>}>
        {o.error && <div className="mb-3"><Msg text={o.error} /></div>}
        {(o.funds || []).length > 0 && <div className="mb-3 flex flex-wrap gap-3">{o.funds.map((f) => <div key={f.currency} className="rounded-xl border border-line bg-black/15 px-4 py-2"><span className="text-[12px] text-muted">{f.currency} available</span><b className="block text-lg text-white">{fmt.money(f.available)}</b>{f.pending ? <small className="text-muted">pending {fmt.money(f.pending)}</small> : null}</div>)}</div>}
        <form onSubmit={saveKey} className="flex flex-col gap-3">
          <Field label={<>Giftbit API key <Badge s={o.keySaved ? 'on' : 'off'}>{o.keySaved ? 'saved' : 'not set'}</Badge></>}><input type="password" name="key" autoComplete="off" placeholder={o.keySaved ? 'paste a new key to replace' : 'paste your Giftbit API key'} /></Field>
          <div className="flex items-center gap-2"><Button kind="green" type="submit">Save key</Button>{o.keySaved && <Button size="sm" kind="red" onClick={() => confirm('Remove the Giftbit API key? Gift cards stop working until you add one.') && aapi('adminSaveGiftbitKey', { clear: true }).then(load)}>Remove key</Button>}<Msg text={km} /></div>
        </form>
      </Panel>
      <Panel title="Settings">
        <form key={JSON.stringify(st)} onSubmit={saveSet} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Gift cards on Cashout"><YesNo name="gbCatalog" value={st.gbCatalog} yes="Giftbit catalog" no="Off (use Rewards & Stock)" /></Field>
            <Field label="Server"><YesNo name="gbTestbed" value={st.gbTestbed} yes="Testbed (free test money)" no="Live (real money)" /></Field>
            {I({ k: "gbFeePercent", l: "Extra fee % (points)" })}
            {I({ k: "gbMinUsd", l: "Smallest card ($)" })}{I({ k: "gbMaxUsd", l: "Largest card ($)" })}
            <Field label="Send automatically"><YesNo name="gbAutoSend" value={st.gbAutoSend} yes="Yes, small cards instantly" no="No, I approve each one" /></Field>
            {I({ k: "gbAutoMaxUsd", l: "Auto-send up to ($)" })}{I({ k: "gbAutoLevel", l: "Auto-send from member level" })}
          </div>
          <div className="flex items-center gap-3"><Button type="submit">Save settings</Button>{sm && <Msg kind={sm.k} text={sm.t} />}</div>
        </form>
      </Panel>
      <Panel title="How it works">
        <ol className="list-decimal space-y-1 pl-5 text-[13.5px] leading-relaxed">
          <li>Sign up free on the <a href="https://testbedapp.giftbit.com/register/registerGiver" target="_blank" rel="noopener">Giftbit Testbed</a> (free test balance), then go to <b>Account → API keys</b> and paste the key above.</li>
          <li>Members pick any card (Visa, Mastercard, Amazon, …) on Cashout. Requests appear in <Link href="/admin/withdrawals">Withdrawals</Link> with a <b>Send card</b> button (or go out instantly if auto-send is on).</li>
          <li>The member gets a link (email + Withdrawal History) to reveal the code. The value comes from your Giftbit balance.</li>
          <li>Going live: create a production account at <a href="https://app.giftbit.com/register/registerGiver" target="_blank" rel="noopener">app.giftbit.com</a>, add funds, paste the <b>live</b> key and set Server to Live.</li>
        </ol>
      </Panel>
    </>
  );
}

/* ---------- offerwalls ---------- */
const WCATS = ['tasks', 'offers', 'surveys', 'games', 'videos'];
function pbUrl(base, w) { return base + (base.includes('?') ? '&' : '?') + 'wall=' + encodeURIComponent(w.id || 'WALL_ID') + '&key=' + (w.postbackKey || 'KEY_MADE_ON_SAVE') + (w.postbackParams ? '&' + w.postbackParams : ''); }
export function Walls() {
  const [r, load, e] = useLoad(() => aapi('adminWalls'));
  const [preset, setPreset] = useState('custom'), [ed, setEd] = useState(null);
  if (e) return <ErrorBox error={e} />;
  if (!r) return <Loading />;
  const P = r.presets || { custom: { name: 'Custom' } };
  const base = r.postbackBaseUrl ? r.postbackBaseUrl.replace(/[?&]action=postback/, '') : (typeof location !== 'undefined' ? location.origin : '') + '/api/postback';
  function add() { const pr = { ...(P[preset] || {}) }; pr.id = preset === 'custom' ? '' : preset; pr.active = 'false'; setEd({ w: pr, isNew: true, preset }); }
  return (
    <>
      <Panel pad={false} title="Offerwalls" right={<span className="flex gap-2"><select value={preset} onChange={(ev) => setPreset(ev.target.value)} className="!w-[170px] !py-1.5">{Object.keys(P).map((k) => <option key={k} value={k}>{k === 'custom' ? 'Custom / other' : P[k].name}</option>)}</select><Button size="sm" kind="green" onClick={add}>+ Add</Button></span>}>
        <Table head={['Wall', 'Category', 'Status', 'Postbacks', 'Errors', 'Coins credited', '']} empty="No offerwalls."
          rows={r.walls.map((w) => [<span key="n"><b style={{ color: w.color }}>{w.name}</b> <span className="text-[12px] text-muted">{w.id}{w.wallUrl ? '' : ' · no link'}</span></span>, w.category, <Badge key="s" s={w.active === 'true' ? 'on' : 'off'} />, w.postbacks, w.errors ? <span key="e" className="text-red-300">{w.errors}</span> : 0, fmt.c(w.earned),
            <span key="a" className="flex gap-1.5 whitespace-nowrap"><Button size="sm" onClick={() => setEd({ w, isNew: false })}>Edit</Button><Link href={'/admin/postbacks?wall=' + encodeURIComponent(w.id)} className="rounded-[10px] border border-line px-3 py-1.5 text-xs font-bold !text-white">Log</Link><Button size="sm" kind="red" onClick={() => confirm('Delete this offerwall? Its postbacks will stop working.') && aapi('adminDeleteWall', { id: w.id }).then(load).catch(err)}>×</Button></span>])} />
      </Panel>
      {ed && <WallEditor key={(ed.w.id || 'new') + ed.isNew} {...ed} presets={P} algos={r.algos} base={base} onClose={() => setEd(null)} onSaved={(id) => load().then(() => setEd(null))} />}
      <p className="text-[13px] text-muted">Postback URL base: <span className="mono">{base}</span> — the full link for each wall is shown when you edit it.</p>
    </>
  );
}
function WallEditor({ w, isNew, presets, algos, base, onClose, onSaved }) {
  const [vals, setVals] = useState({ id: w.id || '', postbackParams: w.postbackParams || '' }), [m, setM] = useState(''), [busy, setBusy] = useState(false), [tu, setTu] = useState('admin'), [ta, setTa] = useState(100), [out, setOut] = useState('');
  const last = useRef(''), ref = useRef(null);
  useEffect(() => { ref.current && ref.current.scrollIntoView({ behavior: 'smooth' }); }, []);
  const preset = presets[w.id] || null;
  const I = ({ n, l, ...p }) => <Field key={n} label={l}><input name={n} defaultValue={w[n] || ''} {...p} /></Field>;
  async function save(ev) {
    ev.preventDefault(); const d = formData(ev.currentTarget); setBusy(true); setM('');
    try { await aapi('adminSaveWall', { wall: d, isNew, newKey: !!d.newKey }); onSaved(d.id.toLowerCase()); } catch (x) { setM(x.message); setBusy(false); }
  }
  async function test(rev) {
    try { const x = await aapi('adminTestPostback', { id: w.id, username: tu, amount: ta, reverse: rev, txid: rev ? last.current : '' }); if (!rev) last.current = x.txid; setOut('Sent: ' + x.sent + '\nReply: ' + x.response); } catch (x) { setOut('Error: ' + x.message); }
  }
  return (
    <div ref={ref}>
      <Panel title={(isNew ? 'Add' : 'Edit') + ' offerwall: ' + (w.name || 'new')} right={<button type="button" className="text-sm text-sky" onClick={onClose}>Close ×</button>}>
        <form onSubmit={save} onInput={(ev) => { const f = ev.currentTarget; setVals({ id: f.id.value, postbackParams: f.postbackParams.value }); }} className="flex flex-col gap-3">
          {preset && preset.help && <Msg kind="info" text={preset.help} />}
          <div className="grid gap-3 sm:grid-cols-3">
            {I({ n: "id", l: "Wall ID (lowercase)", readOnly: !isNew })}{I({ n: "name", l: "Display name" })}
            <Field label="Category"><select name="category" defaultValue={w.category || 'offers'}>{WCATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
            {I({ n: "description", l: "Short description" })}{I({ n: "badge", l: "Ribbon (HOT, +20%…)" })}
            <div className="grid grid-cols-2 gap-3">{I({ n: "color", l: "Color" })}{I({ n: "sort", l: "Order" })}</div>
          </div>
          {I({ n: "logo", l: "Logo image URL (optional — only logos you have the right to use)" })}
          {I({ n: "wallUrl", l: "Offerwall link (can be added later) — put {user_id} where the member ID goes", placeholder: "https://network.com/wall?app=123&uid={user_id}" })}
          <div className="flex flex-wrap gap-4 text-[13.5px]">
            <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={w.active === 'true'} /> Active</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="embed" defaultChecked={w.embed !== 'false'} /> Show inside site (iframe)</label>
            {!isNew && <label className="flex items-center gap-2"><input type="checkbox" name="newKey" /> Make new postback key</label>}
          </div>
          <h4 className="mt-2 border-t border-line pt-3 font-bold text-white">Postback</h4>
          {I({ n: "postbackParams", l: "Postback parameters (our_name={THEIR_MACRO}&…)" })}
          <div className="grid gap-3 sm:grid-cols-3">
            {I({ n: "paramUser", l: "User param" })}{I({ n: "paramTx", l: "Transaction ID param" })}{I({ n: "paramAmount", l: "Coins param" })}
            {I({ n: "amountMultiplier", l: "Coins multiplier" })}{I({ n: "paramPayout", l: "Revenue ($) param" })}{I({ n: "paramOffer", l: "Offer name param" })}
            {I({ n: "paramStatus", l: "Status param" })}{I({ n: "reversalValues", l: "Chargeback values (comma)" })}{I({ n: "pendingValues", l: "Pending values (comma)" })}
            <Field label="Hash"><select name="hashAlgo" defaultValue={w.hashAlgo || 'none'}>{(algos || ['none']).map((a) => <option key={a}>{a}</option>)}</select></Field>
            {I({ n: "hashParam", l: "Hash param" })}{I({ n: "hashTemplate", l: "Hash formula e.g. {user}{rev}{secret}" })}
            {I({ n: "secret", l: "Secret key" })}{I({ n: "successResponse", l: "Reply on success" })}
          </div>
          {w.postbackKey ? (
            <Field label="Postback URL — copy this whole line into the network:"><code className="mono block select-all break-all rounded-lg border border-line bg-black/25 p-2 text-[12.5px] text-sky">{pbUrl(base, { id: vals.id, postbackKey: w.postbackKey, postbackParams: vals.postbackParams })}</code></Field>
          ) : <Msg kind="info" text="Press Save Offerwall first, then open Edit again — your postback URL (with its secret key) appears here." />}
          <Msg text={m} /><div><Button kind="green" type="submit" busy={busy}>Save Offerwall</Button></div>
        </form>
        {!isNew && (
          <div className="mt-4 border-t border-line pt-3">
            <b className="text-white">Send test postback</b> <span className="text-[12.5px] text-muted">(wall must be Active)</span>
            <div className="mt-2 flex flex-wrap items-center gap-2"><input value={tu} onChange={(ev) => setTu(ev.target.value)} placeholder="username" className="!w-[160px]" /><input type="number" value={ta} onChange={(ev) => setTa(ev.target.value)} className="!w-[90px]" /> coins
              <Button size="sm" onClick={() => test(false)}>Test credit</Button><Button size="sm" kind="red" onClick={() => test(true)}>Test chargeback</Button></div>
            {out && <pre className="mono mt-2 whitespace-pre-wrap text-[12px]">{out}</pre>}
          </div>
        )}
      </Panel>
    </div>
  );
}

/* ---------- spin event ---------- */
export function SpinEvent() {
  const [d, load, e] = useLoad(() => Promise.all([aapi('adminEvent'), aapi('adminSettings')]));
  const [gm, setGm] = useState(null), [sm, setSm] = useState(''), [ev, setEv] = useState(''), [busy, setBusy] = useState('');
  useEffect(() => { if (d) { const s = settingsMap(d[1]); calc(s.eventPtsPerSpin, s.eventPrizes); } }, [d]);
  if (e) return <ErrorBox error={e} />;
  if (!d) return <Loading />;
  const o = d[0], st = settingsMap(d[1]);
  function calc(perS, prizes) {
    const per = Number(perS) || 1, list = String(prizes || '').split(',').map((x) => x.split(':').map(Number)).filter((x) => x[0] > 0 && x[1] > 0);
    const tw = list.reduce((a, x) => a + x[1], 0), ex = tw ? list.reduce((a, x) => a + x[0] * x[1], 0) / tw : 0;
    setEv(list.length ? 'Average prize: ' + Math.round(ex) + ' points per spin = about ' + ((ex / per) * 100).toFixed(1) + '% extra on offer earnings.' : 'Add at least one prize.');
  }
  async function op(a) {
    if (((a === 'start' && o.start) || a === 'restart') && !confirm('Start a new event? Everyone\'s spins and progress reset.')) return;
    setBusy(a); try { await aapi('adminEvent', { op: a }); load(); } catch (x) { alert(x.message); } finally { setBusy(''); }
  }
  async function grant(evt) {
    evt.preventDefault(); const f = evt.currentTarget, g = formData(f); setGm(null);
    try { const r = await aapi('adminEventGrant', g); setGm({ k: 'ok', t: (Number(g.spins) > 0 ? 'Gave ' + g.spins : 'Took back ' + -g.spins) + ' spin(s). ' + r.username + ' now has ' + r.spinsLeft + ' unused.' }); f.reset(); setTimeout(load, 1200); } catch (x) { setGm({ k: 'err', t: x.message }); }
  }
  async function save(evt) { evt.preventDefault(); try { await aapi('adminSaveSettings', { settings: formData(evt.currentTarget) }); setSm(''); load(); } catch (x) { setSm(x.message); } }
  return (
    <>
      <Panel title="Spin event" right={<Badge s={o.on ? 'on' : 'off'}>{o.on ? 'LIVE' : 'OFF'}</Badge>}>
        <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">{[[o.spins, 'spins this event'], [fmt.c(o.given), 'points given'], [o.players, 'players'], [o.start ? fmt.dt(o.start) : '—', 'started']].map(([v, l]) => <div key={l} className="rounded-xl border border-line bg-black/15 p-3"><b className="block text-lg text-white">{v}</b><span className="text-[12px] text-muted">{l}</span></div>)}</div>
        <div className="flex flex-wrap gap-2">
          {o.on ? <Button kind="red" busy={busy === 'stop'} onClick={() => op('stop')}>Turn event OFF</Button> : <>{o.start && <Button kind="green" busy={busy === 'resume'} onClick={() => op('resume')}>Turn event ON (continue)</Button>}<Button kind="green" busy={busy === 'start'} onClick={() => op('start')}>{o.start ? 'Start a NEW event' : 'Turn event ON'}</Button></>}
          {o.on && <Button kind="ghost" size="sm" busy={busy === 'restart'} onClick={() => op('restart')}>Restart (reset everyone&apos;s spins)</Button>}
        </div>
        <p className="mt-2 text-[13px] text-muted">When ON, a gold <b className="text-gold">Event</b> button appears in the menu for everyone. Only offer points earned after the event started count.</p>
      </Panel>
      <Panel title="Give free spins">
        {o.on ? (
          <form onSubmit={grant} className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-3"><Field label="Member username"><input name="username" required autoComplete="off" /></Field><Field label="Spins"><input type="number" name="spins" defaultValue={1} min={-1000} max={1000} required /></Field><Field label="Note (optional)"><input name="note" maxLength={120} placeholder="e.g. giveaway winner" /></Field></div>
            <div className="flex flex-wrap items-center gap-3"><Button kind="green" type="submit">Give spins</Button><span className="text-[12.5px] text-muted">Use a minus number to take unused spins back.</span>{gm && <Msg kind={gm.k} text={gm.t} />}</div>
          </form>
        ) : <p className="text-muted">Turn the event on to give spins.</p>}
        {o.grants.length > 0 && <div className="mt-3 -mx-4 -mb-4 border-t border-line"><Table head={['When', 'Member', 'Spins', 'By', 'Note']} rows={o.grants.map((x) => [fmt.ago(x.date), x.username, <span key="s" className={x.spins > 0 ? 'text-money' : 'text-red-300'}>{x.spins > 0 ? '+' : ''}{x.spins}</span>, x.admin, x.note || '—'])} /></div>}
      </Panel>
      <Panel title="Settings">
        <form key={st.eventPrizes + st.eventName} onSubmit={save} onInput={(evt) => { const f = evt.currentTarget; calc(f.eventPtsPerSpin.value, f.eventPrizes.value); }} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Event name"><input name="eventName" defaultValue={st.eventName || ''} /></Field><Field label="Offer points per spin"><input type="number" min="1" name="eventPtsPerSpin" defaultValue={st.eventPtsPerSpin || '1000'} /></Field></div>
          <Field label="Prizes (points:weight, comma separated — higher weight = more likely)"><input name="eventPrizes" defaultValue={st.eventPrizes || ''} /></Field>
          <p className="text-[13px] text-muted">{ev}</p>
          <Msg text={sm} /><div><Button type="submit">Save</Button></div>
        </form>
      </Panel>
      <Panel pad={false} title="Latest spins"><Table head={['When', 'Member', 'Prize']} empty="No spins yet." rows={o.recent.map((x) => [fmt.ago(x.date), x.username, <span key="p" className="text-money">+{fmt.c(x.prize)}</span>])} /></Panel>
    </>
  );
}

/* ---------- settings ---------- */
const SGROUPS = [
  ['General', 'Site name, links and the banner members see', [['siteName', 'Site name'], ['siteUrl', 'Site address (URL)'], ['announcement', 'Announcement banner (empty = none)'], ['adminPin', 'Admin login PIN (empty = no PIN)'], ['adminEmail', 'Admin email (new ticket alerts)']]],
  ['Points & rewards', 'How much points are worth and free bonuses', [['coinsPerDollar', 'Points per $1'], ['signupBonus', 'Sign-up bonus (points)'], ['referralPercent', 'Referral commission (%)'], ['levelCoins', 'Points per level'], ['faucetCoins', 'Faucet points per claim'], ['faucetMinutes', 'Minutes between faucet claims'], ['faucetLevelBonus', 'Extra faucet points per level'], ['holdOverPts', 'Hold offers worth more than (points, 0 = never)'], ['holdDays', 'Days before held offers release']]],
  ['Daily goal & poll', 'Daily bonus for active members', [['dailyGoalTasks', 'Tasks needed for the daily goal'], ['dailyGoalCoins', 'Daily goal bonus (points, 0 = off)'], ['pollQuestion', 'Daily poll question'], ['pollOptions', 'Poll answers (separate with |)'], ['pollCoins', 'Points for voting']]],
  ['Contests & chat', 'Leaderboard prizes and chat rules', [['lbDaily', 'Daily contest prizes'], ['lbWeekly', 'Weekly contest prizes'], ['lbMonthly', 'Monthly contest prizes'], ['chatMinEarned', 'Points needed before a member can chat']]],
  ['Instant crypto payouts', 'Automatic payouts for trusted members', [['payoutProvider', 'Provider (off / nowpayments / demo)'], ['instantCryptoLevel', 'Member level needed'], ['instantCryptoMaxUsd', 'Max per payout ($)'], ['instantCryptoDailyUsd', 'Max per member per day ($)'], ['instantCryptoDailyTotalUsd', 'Max for the whole site per day ($)'], ['instantMinAgeDays', 'Account age needed (days)'], ['nowSandbox', 'Use NOWPayments test server']]],
  ['Advanced', 'Only change these if you know you need to', [['autoGiftCards', 'Deliver gift card codes from stock automatically'], ['postbackBaseUrl', 'Postback URL (blank = this site\'s /api/postback)']]]
];
export function Settings() {
  const [l, load, e] = useLoad(() => aapi('adminSettings'));
  const [m, setM] = useState(null);
  if (e) return <ErrorBox error={e} />;
  if (!l) return <Loading />;
  const v = {}, desc = {}; l.forEach((x) => { v[x.key] = x.value; desc[x.key] = x.description; });
  async function save(ev) { ev.preventDefault(); setM(null); try { await aapi('adminSaveSettings', { settings: formData(ev.currentTarget) }); setM({ k: 'ok', t: 'Saved.' }); load(); } catch (x) { setM({ k: 'err', t: x.message }); } }
  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      {SGROUPS.map(([g, sub, fields], i) => (
        <details key={g} open={i === 0} className="group rounded-2xl border border-line bg-ink-800">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3"><span><b className="block text-white">{g}</b><small className="text-[12.5px] text-muted">{sub}</small></span><span className="text-muted transition group-open:rotate-90">›</span></summary>
          <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2">
            {fields.filter(([k]) => k in v || k === 'postbackBaseUrl').map(([k, label]) => {
              const val = v[k] == null ? '' : v[k];
              return <Field key={k} label={label}>{/^(true|false)$/.test(val) ? <YesNo name={k} value={val} /> : String(val).length > 60 || k === 'announcement' ? <textarea name={k} rows={2} defaultValue={val} title={desc[k] || ''} /> : <input name={k} defaultValue={val} title={desc[k] || ''} autoComplete="off" />}</Field>;
            })}
          </div>
        </details>
      ))}
      <p className="text-[13px] text-muted">Gift cards and the spin event have their own pages in the menu.</p>
      <div className="sticky bottom-0 flex items-center gap-3 rounded-xl border border-line bg-[#161618]/95 p-3 backdrop-blur"><Button kind="green" type="submit">Save settings</Button>{m && <Msg kind={m.k} text={m.t} />}</div>
    </form>
  );
}
