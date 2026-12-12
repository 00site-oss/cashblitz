'use client';
import { useState } from 'react';
import Icon from './Icon';

export function cx(...a) { return a.filter(Boolean).join(' '); }

const BTN = {
  blue: 'bg-gradient-to-b from-[#5aaaf0] to-[#2a78c8] border-[#1d5d9e] text-white',
  green: 'bg-gradient-to-b from-[#5cc061] to-[#2e8b3a] border-[#25722f] text-white',
  orange: 'bg-gradient-to-b from-[#ffa24a] to-[#e86c1a] border-[#b95210] text-white',
  red: 'bg-gradient-to-b from-[#ee6a5f] to-[#c43a30] border-[#9a2a22] text-white',
  gold: 'bg-gradient-to-b from-[#ffd451] to-[#e8a514] border-[#c98612] text-[#3b2a00]',
  ghost: 'bg-white/5 border-line text-white hover:bg-white/10'
};
export function Button({ kind = 'blue', size = 'md', className, busy, children, ...p }) {
  const sz = size === 'sm' ? 'px-3 py-1.5 text-xs' : size === 'lg' ? 'px-6 py-3 text-[15px]' : 'px-4 py-2 text-sm';
  return (
    <button {...p} disabled={busy || p.disabled}
      className={cx('inline-flex items-center justify-center gap-2 rounded-[10px] border font-bold shadow-[inset_0_1px_0_rgb(255_255_255/.25)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50', BTN[kind], sz, className)}>
      {busy ? 'Please wait…' : children}
    </button>
  );
}
export function LinkButton({ kind = 'blue', size = 'md', className, children, ...p }) {
  const sz = size === 'sm' ? 'px-3 py-1.5 text-xs' : size === 'lg' ? 'px-6 py-3 text-[15px]' : 'px-4 py-2 text-sm';
  return <a {...p} className={cx('inline-flex items-center justify-center gap-2 rounded-[10px] border font-bold !text-white shadow-[inset_0_1px_0_rgb(255_255_255/.25)] transition hover:brightness-110', BTN[kind], kind === 'gold' && '!text-[#3b2a00]', sz, className)}>{children}</a>;
}

export function Card({ className, children, ...p }) {
  return <div {...p} className={cx('rounded-2xl border border-line bg-ink-800', className)}>{children}</div>;
}
export function Panel({ title, right, className, children, pad = true }) {
  return (
    <Card className={cx('overflow-hidden', className)}>
      {title && <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3"><h3 className="text-[15px] font-bold text-white">{title}</h3>{right}</div>}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </Card>
  );
}
export function SectionHead({ title, right }) {
  return <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="text-[19px] font-bold text-white">{title}</h2>{right}</div>;
}

const BADGE = {
  Paid: 'bg-green-500/15 text-green-300 border-green-500/40', Credited: 'bg-green-500/15 text-green-300 border-green-500/40', active: 'bg-green-500/15 text-green-300 border-green-500/40', on: 'bg-green-500/15 text-green-300 border-green-500/40', Open: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  Pending: 'bg-amber-500/15 text-amber-300 border-amber-500/40', Held: 'bg-amber-500/15 text-amber-300 border-amber-500/40', Processing: 'bg-sky-500/15 text-sky-300 border-sky-500/40', flagged: 'bg-amber-500/15 text-amber-300 border-amber-500/40', muted: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  Denied: 'bg-red-500/15 text-red-300 border-red-500/40', Reversed: 'bg-red-500/15 text-red-300 border-red-500/40', Rejected: 'bg-red-500/15 text-red-300 border-red-500/40', banned: 'bg-red-500/15 text-red-300 border-red-500/40', off: 'bg-slate-500/15 text-slate-300 border-slate-500/40', Closed: 'bg-slate-500/15 text-slate-300 border-slate-500/40'
};
export function Badge({ s, children }) {
  return <span className={cx('inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide', BADGE[s] || 'border-line bg-white/5 text-soft')}>{children || s}</span>;
}

export function Msg({ text, kind = 'err' }) {
  if (!text) return null;
  const k = kind === 'ok' ? 'border-green-500/40 bg-green-500/10 text-green-200' : kind === 'info' ? 'border-sky-500/40 bg-sky-500/10 text-sky-100' : 'border-red-500/40 bg-red-500/10 text-red-200';
  return <p className={cx('rounded-lg border px-3 py-2 text-sm', k)}>{text}</p>;
}

export function Field({ label, hint, children, className }) {
  return <label className={cx('flex flex-col gap-1.5 text-[13px] font-semibold text-soft', className)}><span>{label}{hint && <em className="ml-1 font-normal not-italic text-muted">{hint}</em>}</span>{children}</label>;
}

export function Table({ head, rows, empty = 'Nothing here yet.' }) {
  if (!rows || !rows.length) return <p className="p-4 text-sm text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-[13.5px]">
        <thead><tr className="border-b border-line text-[12px] uppercase tracking-wide text-muted">{head.map((h, i) => <th key={i} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line/60 last:border-0 hover:bg-white/[.02]">{r.map((c, j) => <td key={j} className="px-4 py-2.5 align-middle">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-scrollbar flex gap-1 overflow-x-auto">
      {tabs.map(([k, label, n]) => (
        <button key={k} type="button" onClick={() => onChange(k)}
          className={cx('flex-none rounded-lg px-3 py-1.5 text-[13px] font-semibold transition', value === k ? 'bg-brand text-white' : 'text-muted hover:bg-white/5 hover:text-white')}>
          {label}{n ? <span className="ml-1.5 rounded-full bg-white/15 px-1.5 text-[11px]">{n}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 pt-[8vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx('w-full rounded-2xl border border-line bg-ink-800 shadow-2xl', wide ? 'max-w-3xl' : 'max-w-md')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5"><h2 className="text-lg font-bold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-white/10 hover:text-white"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Loading({ text = 'Loading…' }) { return <p className="py-10 text-center text-muted">{text}</p>; }
export function ErrorBox({ error }) { return error ? <div className="py-6"><Msg text={error} /></div> : null; }

export function Bar({ pct, className }) {
  return <div className={cx('h-2.5 overflow-hidden rounded-full border border-line bg-[#151517]', className)}><div className="h-full rounded-full bg-gradient-to-r from-[#7fd6ff] to-[#2a78c8]" style={{ width: Math.max(0, Math.min(100, pct)) + '%' }} /></div>;
}

/** Collects named inputs of a form into an object. */
export function formData(form) {
  const o = {};
  for (const el of form.elements) if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  return o;
}

export function useAsync() {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  async function go(fn, okText) {
    setBusy(true); setMsg(null);
    try { const r = await fn(); if (okText) setMsg({ kind: 'ok', text: typeof okText === 'function' ? okText(r) : okText }); return r; }
    catch (e) { setMsg({ kind: 'err', text: e.message }); return undefined; }
    finally { setBusy(false); }
  }
  return { busy, msg, setMsg, go };
}

export function Empty({ children }) { return <div className="rounded-2xl border border-dashed border-line p-8 text-center text-muted">{children}</div>; }
export { Icon };
