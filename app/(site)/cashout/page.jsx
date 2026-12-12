'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage, PayRef } from '@/components/member';
import { Badge, Button, Card, ErrorBox, Loading, Modal, Msg, Panel, Table, cx } from '@/components/ui';
import { api, fmt, payIcon } from '@/lib/client';

const RCAT = [['cash', 'Cash'], ['crypto', 'Crypto'], ['giftcard', 'Gift Cards']];

export default function Cashout() { return <MemberPage title="Cash Out" side={false}><Inner /></MemberPage>; }

function Inner() {
  const { me, user, cpd, refreshMe } = useApp();
  const [rewards, setRewards] = useState(null), [wd, setWd] = useState(null), [err, setErr] = useState(''), [pick, setPick] = useState(null), [done, setDone] = useState(''), [tab, setTab] = useState(''), [all, setAll] = useState(false);
  const load = useCallback(async () => {
    try { await refreshMe(); const [r, w] = await Promise.all([api('rewards'), api('myWithdrawals')]); setRewards(r); setWd(w); } catch (e) { setErr(e.message); }
  }, [refreshMe]);
  useEffect(() => { load(); }, [load]);
  const processing = wd && wd.some((x) => x.status === 'Processing');
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(() => { api('syncMyPayouts').then((l) => { if (!l.some((x) => x.status === 'Processing')) setWd(l); }).catch(() => {}); }, 45000);
    return () => clearInterval(t);
  }, [processing]);
  if (err) return <ErrorBox error={err} />;
  if (!rewards || !wd) return <Loading />;
  const cat = (me && me.giftCatalog) || {};
  const tabs = RCAT.filter(([k]) => (k === 'giftcard' && cat.on) || rewards.some((r) => r.category === k && !(cat.on && k === 'giftcard')));
  const cur = tab || (tabs[0] && tabs[0][0]);
  const list = rewards.filter((r) => r.category === cur && !(cat.on && cur === 'giftcard'));
  const hist = all ? wd : wd.slice(0, 5);
  function finished(text) { setPick(null); setDone(text); load(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[22px] font-bold text-white">Cash out</h1><p className="text-[13px] text-muted">Pick a method — most payouts arrive within minutes.</p></div>
        <div className="text-right"><span className="text-[12px] text-muted">Balance</span><b className="block text-[24px] font-extrabold leading-none text-white">{fmt.usd(user.balance, cpd)} <span className="text-[13px] font-semibold text-muted">· {fmt.c(user.balance)} pts</span></b></div>
      </div>
      {done && <Msg kind="ok" text={done} />}

      <div className="flex gap-1 rounded-xl border border-line bg-ink-800 p-1">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cx('flex-1 rounded-lg py-2 text-[14px] font-semibold transition', cur === k ? 'bg-brand text-white' : 'text-muted hover:text-white')}>{label}</button>
        ))}
      </div>

      {cur === 'giftcard' && cat.on ? <GiftCatalog onDone={finished} /> : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {list.map((r) => (
            <button key={r.id} type="button" disabled={!r.active} onClick={() => setPick(r)}
              className="group flex items-center gap-3 rounded-xl border border-line bg-ink-800 p-3 text-left transition hover:border-brand-2 hover:bg-ink-700 disabled:opacity-40">
              <img src={r.logo || payIcon(r.name)} alt="" className="h-9 w-9 flex-none rounded-lg" />
              <span className="min-w-0"><b className="block truncate text-[14px] text-white">{r.name}</b>
                <small className="text-[12px] text-muted">{r.active ? 'from ' + fmt.usd(r.denoms[0] || r.minCoins, cpd) : 'Unavailable'}{r.instant && r.active ? ' · ⚡' : ''}</small></span>
            </button>
          ))}
        </div>
      )}

      <section>
        <h2 className="mb-2 text-[15px] font-bold text-white">History</h2>
        {wd.length ? (
          <div className="overflow-hidden rounded-xl border border-line bg-ink-800">
            {hist.map((x) => (
              <div key={x.id} className="flex items-start justify-between gap-3 border-b border-line/60 px-4 py-3 last:border-0">
                <div className="min-w-0"><b className="block truncate text-[14px] text-white">{x.rewardName}</b><small className="text-[12px] text-muted">{fmt.dt(x.requested)}</small><div className="mt-0.5 text-[12.5px]"><PayRef w={x} /></div></div>
                <div className="flex flex-none flex-col items-end gap-1"><b className="text-[14px] text-white">{fmt.money(x.usd)}</b><Badge s={x.status} /></div>
              </div>
            ))}
            {wd.length > 5 && <button type="button" onClick={() => setAll(!all)} className="w-full py-2.5 text-[13px] font-semibold text-sky hover:bg-white/5">{all ? 'Show less' : 'Show all (' + wd.length + ')'}</button>}
          </div>
        ) : <p className="text-[13.5px] text-muted">No withdrawals yet.</p>}
      </section>

      <Modal open={!!pick} title={pick ? pick.name : ''} onClose={() => setPick(null)}>{pick && <Picker key={pick.id} r={pick} onDone={finished} />}</Modal>
    </div>
  );
}

function Picker({ r, onDone }) {
  const { me, user, cpd, setUser } = useApp();
  const opts = r.denoms.length ? r.denoms : [1, 2, 5, 10].map((k) => r.minCoins * k);
  const [sel, setSel] = useState(opts[0]), [custom, setCustom] = useState(''), [addr, setAddr] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const ref = useRef(null), ins = me.instant || {};
  useEffect(() => { ref.current && ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); setSel(opts[0]); setCustom(''); setMsg(''); }, [r.id]); // eslint-disable-line
  async function buy() {
    if (!confirm('Withdraw ' + fmt.usd(sel, cpd) + ' as ' + r.name + ' for ' + fmt.c(sel + r.feeCoins) + ' points?')) return;
    setBusy(true); setMsg('');
    try {
      const x = await api('withdraw', { reward: r.id, coins: sel, address: addr });
      setUser(x.user);
      const w = x.withdrawal;
      onDone(w.txHash ? 'Sent! Transaction hash: ' + w.txHash : x.processing ? 'Sending now! The transaction hash will appear in a few minutes.' : x.instant ? 'Done! Your code is in Withdrawal History.' : 'Request sent! You\'ll get a notification when it\'s paid.' + (x.instantMsg ? ' (' + x.instantMsg + ')' : ''));
    } catch (e) { setMsg(e.message); setBusy(false); }
  }
  return (
    <div ref={ref} className="flex flex-col gap-1">
      {r.instant && <div className="mb-3"><Msg kind={user.level >= ins.level ? 'ok' : 'info'} text={user.level >= ins.level ? '⚡ Instant payout — sent to your wallet in minutes; the transaction hash shows in your history.' : '⚡ Instant crypto unlocks at level ' + ins.level + ' (you are level ' + user.level + '). Until then it is sent manually.'} /></div>}
      <Denoms opts={opts} sel={sel} onPick={(d) => { setCustom(''); setSel(d); }} label={(d) => [fmt.usd(d, cpd), fmt.c(d) + ' pts']} />
      {!r.denoms.length && <div className="mt-2 flex items-center gap-2 text-[13px] text-muted">Custom (points): <input type="number" min={r.minCoins} step="1" value={custom} className="!w-[130px]" onChange={(e) => { setCustom(e.target.value); if (Number(e.target.value)) setSel(Number(e.target.value)); }} /></div>}
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="w-full text-[13.5px]"><Row k="Value" v={fmt.usd(sel, cpd)} /><Row k="Fee" v={fmt.c(r.feeCoins) + ' pts'} /><Row k="Total" v={<span className="text-gold">{fmt.c(sel + r.feeCoins)} pts</span>} /></div>
        <div className="flex w-full flex-col gap-2">
          {r.field ? <label className="text-[13px] font-semibold">{r.field}<input value={addr} onChange={(e) => setAddr(e.target.value)} required className="mt-1" /></label> : <span className="text-[13px] text-muted">Your code appears in Withdrawal History.</span>}
          <Msg text={msg} />
        </div>
        <Button kind="orange" size="lg" className="w-full" busy={busy} onClick={buy}>Request Withdrawal</Button>
      </div>
    </div>
  );
}
function Row({ k, v }) { return <div className="flex justify-between gap-4 border-b border-line/60 py-1 last:border-0"><span className="text-muted">{k}</span><b className="text-white">{v}</b></div>; }
function Denoms({ opts, sel, onPick, label }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opts.map((d) => { const [a, b] = label(d); return (
        <button key={d} type="button" onClick={() => onPick(d)} className={cx('min-w-[86px] rounded-lg border px-3 py-2 text-center', Number(sel) === Number(d) ? 'border-brand-2 bg-brand/30' : 'border-line bg-ink-800 hover:border-line-strong')}>
          <b className="block text-white">{a}</b><span className="text-[11.5px] text-muted">{b}</span>
        </button>
      ); })}
    </div>
  );
}

function GiftCatalog({ onDone }) {
  const [q, setQ] = useState(''), [list, setList] = useState(null), [total, setTotal] = useState(0), [err, setErr] = useState(''), [brand, setBrand] = useState(null), [more, setMore] = useState(false);
  const seq = useRef(0);
  const load = useCallback(async (search, offset, prev) => {
    const my = ++seq.current;
    try { const r = await api('giftBrands', { search, offset }); if (my !== seq.current) return; setTotal(r.total); setList(prev.concat(r.brands)); setErr(''); }
    catch (e) { if (my === seq.current) setErr(e.message); } finally { setMore(false); }
  }, []);
  useEffect(() => { const t = setTimeout(() => load(q, 0, []), q ? 450 : 0); return () => clearTimeout(t); }, [q, load]);
  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search gift cards (Visa, Amazon, Starbucks...)" className="mb-3" />
      {err ? <Msg text={err} /> : !list ? <p className="text-muted">Loading gift cards…</p> : list.length ? (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {list.map((x) => (
              <button key={x.code} type="button" onClick={() => setBrand(x)} className="flex flex-col items-center gap-2 rounded-xl border border-line bg-ink-800 p-2.5 hover:border-brand-2">
                <div className="flex h-14 w-full items-center justify-center rounded-lg bg-white">{x.image ? <img src={x.image} alt={x.name} loading="lazy" className="max-h-12 max-w-[92%]" /> : <b className="text-[#333]">{x.name}</b>}</div>
                <b className="text-[13px] text-white">{x.name}</b>
              </button>
            ))}
          </div>
          {list.length < total && <div className="mt-3 text-center"><Button kind="ghost" busy={more} onClick={() => { setMore(true); load(q, list.length, list); }}>Show more ({total - list.length})</Button></div>}
        </>
      ) : <p className="text-muted">No gift cards match.</p>}
      <Modal open={!!brand} title={brand ? brand.name : ''} onClose={() => setBrand(null)}>{brand && <GiftPick key={brand.code} code={brand.code} onDone={(t) => { setBrand(null); onDone(t); }} />}</Modal>
    </>
  );
}

function GiftPick({ code, onDone }) {
  const { user, cpd, setUser } = useApp();
  const [b, setB] = useState(null), [err, setErr] = useState(''), [sel, setSel] = useState(0), [custom, setCustom] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const ref = useRef(null);
  useEffect(() => { api('giftBrand', { code }).then((x) => { setB(x); }).catch((e) => setErr(e.message)); }, [code]);
  useEffect(() => { ref.current && ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [b]);
  const opts = b ? (() => { const o = b.options.slice(); if (b.range) [1, 2, 5, 10, 15, 20, 25, 50, 100].forEach((v) => { if (v >= b.range.min && v <= b.range.max && !o.includes(v)) o.push(v); }); return o.sort((x, y) => x - y); })() : [];
  useEffect(() => { if (opts.length && !sel) setSel(opts[0]); }, [b]); // eslint-disable-line
  const pts = (v) => { const x = v * cpd; return Math.round(x + (x * ((b && b.feePct) || 0)) / 100); };
  if (err) return <div className="mt-3"><Msg text={err} /></div>;
  if (!b) return <p className="mt-3 text-muted">Loading amounts…</p>;
  if (!opts.length) return <div className="mt-3"><Msg kind="info" text={b.name + ' is not available in our price range right now. Pick another card.'} /></div>;
  async function buy() {
    if (!confirm('Request a $' + sel.toFixed(2) + ' ' + b.name + ' gift card for ' + fmt.c(pts(sel)) + ' points?')) return;
    setBusy(true); setMsg('');
    try { const x = await api('withdraw', { reward: 'giftbit', code: b.code, usd: sel }); setUser(x.user); onDone(x.instant ? 'Done! Open your gift card from Withdrawal History (we emailed the link too).' : 'Request sent! You\'ll get the gift card link by email once it\'s approved.'); }
    catch (e) { setMsg(e.message); setBusy(false); }
  }
  return (
    <div ref={ref} className="flex flex-col gap-1">
      {b.image && <div className="mb-2 self-start rounded-md bg-white px-2 py-1"><img src={b.image} alt="" className="h-8" /></div>}
      <Denoms opts={opts} sel={sel} onPick={(v) => { setCustom(''); setSel(v); }} label={(v) => ['$' + v, fmt.c(pts(v)) + ' pts']} />
      {b.range && <div className="mt-2 flex items-center gap-2 text-[13px] text-muted">Other amount (${b.range.min}–${b.range.max}): <input type="number" min={b.range.min} max={b.range.max} step="0.01" value={custom} className="!w-[110px]" onChange={(e) => { setCustom(e.target.value); const v = Number(e.target.value); if (v >= b.range.min && v <= b.range.max) setSel(Math.round(v * 100) / 100); }} /></div>}
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="w-full text-[13.5px]"><Row k="Card value" v={'$' + Number(sel).toFixed(2)} /><Row k="Cost" v={<span className="text-gold">{fmt.c(pts(sel))} pts</span>} /></div>
        <div className="flex w-full flex-col gap-1 text-[12.5px] text-muted">
          <span>You get a link to reveal your code, by email to <b className="text-soft">{user.email}</b> and in Withdrawal History.</span>
          {b.disclaimer && <span className="text-[11px]">{b.disclaimer}</span>}
          <Msg text={msg} />
        </div>
        <Button kind="orange" size="lg" className="w-full" busy={busy} onClick={buy}>Request Gift Card</Button>
      </div>
    </div>
  );
}
