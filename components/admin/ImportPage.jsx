'use client';
import { useState } from 'react';
import { aapi } from './AdminShell';
import { Button, Msg, Panel } from '../ui';

const TABLES = ['Settings', 'Rewards', 'GiftCards', 'PromoCodes', 'Offerwalls', 'Transactions', 'Withdrawals', 'Chat', 'Tickets', 'PollVotes', 'EventSpins', 'EventGrants', 'AdminLogs', 'Postbacks', 'Users'];

/** Moves data from the old Google Sheet (downloaded as .xlsx) into PostgreSQL. */
export default function ImportPage() {
  const [file, setFile] = useState(null), [log, setLog] = useState([]), [busy, setBusy] = useState(false), [done, setDone] = useState(null);
  const say = (t) => setLog((l) => l.concat(t));
  async function run() {
    if (!file) return;
    if (!confirm('Replace the data in the new database with the data from this Sheet? Tables found in the file are overwritten.')) return;
    setBusy(true); setLog([]); setDone(null);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      let total = 0;
      for (const t of TABLES) {
        const ws = wb.Sheets[t];
        if (!ws) { say('– ' + t + ': not in file, skipped'); continue; }
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: true }).map((r) => {
          const o = {}; for (const k in r) { const v = r[k]; o[String(k).trim()] = v instanceof Date ? String(v.getTime()) : typeof v === 'boolean' ? String(v) : String(v); } return o;
        }).filter((r) => r.id || r.key);
        if (t === 'Settings') rows.forEach((r) => { if (!r.id && r.key) r.id = r.key; });
        let n = 0;
        for (let i = 0; i < rows.length || i === 0; i += 400) {
          const r = await aapi('adminImport', { table: t, rows: rows.slice(i, i + 400), first: i === 0 });
          n += r.imported; if (!rows.length) break;
        }
        total += n; say('✓ ' + t + ': ' + n + ' rows');
      }
      setDone({ k: 'ok', t: 'Done — ' + total + ' rows moved. Log out and log in again with your admin login from the old site, then re-enter your API keys (NOWPayments, Giftbit) — secrets are not in the Sheet.' });
    } catch (e) { setDone({ k: 'err', t: e.message + ' — fix the problem and run the import again (it is safe to repeat).' }); }
    finally { setBusy(false); }
  }
  return (
    <>
      <Panel title="Move your data from the Google Sheet">
        <ol className="mb-4 list-decimal space-y-1 pl-5 text-[13.5px] leading-relaxed">
          <li>Open your CashBlitz Google Sheet → <b>File → Download → Microsoft Excel (.xlsx)</b>.</li>
          <li>Choose that file below and press <b>Import</b>. Every tab (Users, Transactions, Withdrawals, …) is copied into PostgreSQL. Logins (Sessions) are not copied.</li>
          <li>After it finishes, log in again with your <b>old</b> admin username and password, and paste your API keys again on the Crypto payouts and Gift cards pages.</li>
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files[0] || null)} className="!w-auto" />
          <Button kind="green" busy={busy} disabled={!file} onClick={run}>Import</Button>
        </div>
      </Panel>
      {(log.length > 0 || done) && (
        <Panel title="Progress">
          <pre className="mono whitespace-pre-wrap text-[13px]">{log.join('\n')}</pre>
          {done && <div className="mt-3"><Msg kind={done.k} text={done.t} /></div>}
        </Panel>
      )}
    </>
  );
}
