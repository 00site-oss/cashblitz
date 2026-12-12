'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { MemberPage } from '@/components/member';
import { ErrorBox, Loading } from '@/components/ui';
import { api } from '@/lib/client';

export default function WallPage({ params }) {
  const { id } = use(params);
  return <MemberPage title="Offer Wall" side={false}><Inner id={decodeURIComponent(id)} /></MemberPage>;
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
  if (!w) return <p className="text-red-200">That offer wall is not available. <Link href="/earn">Back</Link></p>;
  const back = (
    <Link href="/earn" aria-label="Back to offerwalls" className="flex h-8 w-8 items-center justify-center rounded-lg !text-soft hover:bg-white/10 hover:!text-white">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
    </Link>
  );
  return (
    <div className="-mx-3 -my-4 flex flex-col md:-mx-5 md:-my-5">
      <div className="flex items-center gap-2 border-b border-line px-2 py-2 md:px-3">
        {back}
        {w.logo ? <img src={w.logo} alt="" className="h-6 max-w-[90px] object-contain" /> : null}
        <b className="flex-1 truncate text-[15px] text-white">{w.name}</b>
        <a href={w.url} target="_blank" rel="noopener" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold !text-muted hover:bg-white/10 hover:!text-white">
          Open in new tab
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></svg>
        </a>
      </div>
      {w.embed ? <iframe src={w.url} title={w.name} className="block h-[calc(100vh-190px)] min-h-[520px] w-full border-0 bg-[#0b1626] md:rounded-b-xl" />
        : <div className="p-10 text-center"><p className="mb-4 text-muted">{w.name} opens in its own tab.</p><a href={w.url} target="_blank" rel="noopener" className="inline-block rounded-[10px] bg-gradient-to-b from-[#5cc061] to-[#2e8b3a] px-6 py-3 font-bold !text-white">Open {w.name}</a></div>}
    </div>
  );
}
