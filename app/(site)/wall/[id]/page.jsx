'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage } from '@/components/member';
import { ErrorBox, LinkButton, Loading, Panel } from '@/components/ui';
import { api } from '@/lib/client';

export default function WallPage({ params }) {
  const { id } = use(params);
  return <MemberPage title="Offer Wall"><Inner id={decodeURIComponent(id)} /></MemberPage>;
}
function Inner({ id }) {
  const { refreshMe } = useApp();
  const [w, setW] = useState(undefined), [err, setErr] = useState('');
  useEffect(() => { api('offerwalls').then((l) => setW(l.find((x) => x.id === id && !x.disabled) || null)).catch((e) => setErr(e.message)); }, [id]);
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) refreshMe(); }, 45000);
    const onMsg = (e) => { if (e.data === 'cb-refresh') refreshMe(); };
    window.addEventListener('message', onMsg);
    return () => { clearInterval(t); window.removeEventListener('message', onMsg); };
  }, [refreshMe]);
  if (err) return <ErrorBox error={err} />;
  if (w === undefined) return <Loading />;
  if (!w) return <p className="text-red-200">That offer wall is not available. <Link href="/offerwalls">Back</Link></p>;
  return (
    <>
      <Panel pad={false} title={w.name} right={<span className="flex gap-1.5"><LinkButton href="/offerwalls" kind="ghost" size="sm">← All</LinkButton><LinkButton href={w.url} target="_blank" rel="noopener" size="sm">New tab</LinkButton></span>}>
        {w.embed ? <iframe src={w.url} title={w.name} className="block h-[75vh] min-h-[520px] w-full border-0 bg-white" />
          : <div className="p-8 text-center"><p className="mb-4 text-muted">This offer wall opens in its own tab.</p><LinkButton kind="green" size="lg" href={w.url} target="_blank" rel="noopener">Open {w.name}</LinkButton></div>}
      </Panel>
      <p className="text-[13px] text-muted">Points are added when the network confirms your completion — usually instantly, some offers take up to 24h.</p>
    </>
  );
}
