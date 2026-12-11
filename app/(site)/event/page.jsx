'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Button, Empty, ErrorBox, Icon, Loading, Msg } from '@/components/ui';
import { api, fmt } from '@/lib/client';

const TIERS = [['Common', '#9fb0c4'], ['Uncommon', '#5fd068'], ['Rare', '#4aa8ff'], ['Epic', '#b57bff'], ['Legendary', '#ffc83d']];
const REP = 14, GAP = 12;

function Coin() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 drop-shadow-[0_4px_6px_rgb(0_0_0/.4)]">
      <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9a0" /><stop offset=".55" stopColor="#f5b82a" /><stop offset="1" stopColor="#c98612" /></linearGradient></defs>
      <circle cx="24" cy="26" r="19" fill="#a8690a" /><circle cx="24" cy="23" r="19" fill="url(#cg)" /><circle cx="24" cy="23" r="14.5" fill="none" stroke="#fff3c4" strokeOpacity=".7" strokeWidth="1.6" />
      <text x="24" y="30" textAnchor="middle" fontFamily="Arial Black,Arial" fontWeight="900" fontSize="19" fill="#9a5f05">$</text>
    </svg>
  );
}

export default function EventPage() {
  const { user, setUser, openAuth } = useApp();
  const [ev, setEv] = useState(null), [err, setErr] = useState(''), [st, setSt] = useState(null), [msg, setMsg] = useState(null), [spinning, setSpinning] = useState(false), [win, setWin] = useState(-1), [hit, setHit] = useState(false);
  const strip = useRef(null), reel = useRef(null), pos = useRef(0);
  useEffect(() => { api('event', {}).then((e) => { setEv(e); setSt(e.me || null); }).catch((e) => setErr(e.message)); }, [user && user.id]); // eslint-disable-line

  const prizes = ev ? ev.prizes : [];
  const sorted = prizes.slice().sort((a, b) => a - b);
  const tier = (v) => TIERS[Math.min(4, Math.floor((sorted.indexOf(v) / sorted.length) * 5))];

  function center(i, animate) {
    const s = strip.current, r = reel.current; if (!s || !r || !s.firstChild) return;
    const tw = s.firstChild.offsetWidth + GAP, x = -(i * tw) + r.clientWidth / 2 - (tw - GAP) / 2;
    s.style.transition = animate ? 'transform 5.2s cubic-bezier(.12,.72,.08,1)' : 'none';
    s.style.transform = 'translateX(' + x + 'px)'; pos.current = i;
  }
  useEffect(() => {
    if (!ev || !ev.on) return;
    center(prizes.length * 2 + Math.floor(prizes.length / 2), false);
    const onR = () => center(pos.current, false);
    window.addEventListener('resize', onR); return () => window.removeEventListener('resize', onR);
  }, [ev]); // eslint-disable-line

  if (err) return <ErrorBox error={err} />;
  if (!ev) return <Loading />;
  if (!ev.on) return <div className="mx-auto my-8 max-w-[520px]"><Empty>There is no event running right now. Check back soon!</Empty></div>;
  const m = st || { spinsLeft: 0, won: 0, toNext: ev.per };

  async function spin() {
    if (!user) return openAuth('login');
    setSpinning(true); setMsg(null); setWin(-1);
    try {
      const r = await api('eventSpin');
      center(prizes.length * 2 + (pos.current % prizes.length), false); void strip.current.offsetWidth;
      const target = prizes.length * (REP - 3) + r.index; center(target, true);
      setTimeout(() => {
        setWin(target); setHit(true); setTimeout(() => setHit(false), 900);
        setUser(r.user); setSt({ ...m, spinsLeft: r.spinsLeft, won: r.won, toNext: r.toNext });
        setMsg({ k: 'ok', t: 'You won ' + fmt.c(r.prize) + ' points!' }); setSpinning(false);
        setTimeout(() => { const i = prizes.length * 2 + r.index; center(i, false); setWin(i); }, 1200);
      }, 5400);
    } catch (e) { setMsg({ k: 'err', t: e.message }); setSpinning(false); }
  }

  const tiles = [];
  for (let k = 0; k < REP; k++) prizes.forEach((v, j) => tiles.push([k * prizes.length + j, v]));
  return (
    <div className="mx-auto flex max-w-[900px] flex-col gap-4">
      <h1 className="flex items-center justify-center gap-2.5 text-center text-[26px] font-extrabold text-gold md:text-[32px]"><Icon name="spark" className="h-6 w-6" />{ev.name}<Icon name="spark" className="h-6 w-6" /></h1>
      <div className="overflow-hidden rounded-2xl border border-gold/35 bg-gradient-to-b from-[#1d3a5e] to-[#10243d] p-4 shadow-[0_0_40px_rgb(255_200_61/.12)]">
        <div ref={reel} className={'relative overflow-hidden rounded-xl border border-line bg-[#0a1a2d] py-5 transition ' + (hit ? 'ring-4 ring-gold/60' : '')}>
          <div ref={strip} className="flex w-max gap-3 will-change-transform">
            {tiles.map(([i, v]) => { const [name, c] = tier(v); return (
              <div key={i} className={'flex h-[132px] w-[116px] flex-none flex-col items-center justify-center gap-1 rounded-xl border-2 bg-gradient-to-b from-[#1c3656] to-[#122842] transition ' + (win === i ? 'scale-105' : '')}
                style={{ borderColor: win === i ? c : c + '55', boxShadow: win === i ? '0 0 26px ' + c : 'inset 0 -26px 30px -18px ' + c + '88' }}>
                <Coin /><b className="text-[17px] text-white">{fmt.c(v)}</b><small className="text-[10.5px] font-bold uppercase tracking-wider" style={{ color: c }}>{name}</small>
              </div>
            ); })}
          </div>
          <span className="pointer-events-none absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-gold shadow-[0_0_14px_#ffc83d]" />
          <span className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 border-x-[10px] border-t-[12px] border-x-transparent border-t-gold" />
          <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 border-x-[10px] border-b-[12px] border-x-transparent border-b-gold" />
          <span className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0a1a2d] to-transparent" /><span className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#0a1a2d] to-transparent" />
        </div>
        <div className="mt-4 flex flex-col items-center gap-1.5 text-center text-[14px]">
          <Button kind="gold" size="lg" className="min-w-[180px]" disabled={spinning || (user && !m.spinsLeft)} onClick={spin}>{spinning ? 'Spinning…' : user ? 'Spin' : 'Log in to spin'}</Button>
          <p>Spins left: <b className="text-white">{m.spinsLeft}</b> · Won during event: <b className="text-gold">{fmt.c(m.won)}</b> pts</p>
          {user && <p className="text-[13px] text-muted">{fmt.c(m.toNext)} more offer points for your next spin</p>}
          {m.bonus ? <p className="text-[13px] text-money">Includes {m.bonus} free spin{m.bonus > 1 ? 's' : ''} from the team</p> : null}
          {msg && <Msg kind={msg.k} text={msg.t} />}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-ink-800 p-4"><h3 className="mb-1 font-bold text-white">How does it work?</h3><p className="text-[14px] text-muted">Every <b className="text-soft">{fmt.c(ev.per)} points</b> you earn from offers during the event gives you 1 spin, with prizes from {fmt.c(sorted[0])} to {fmt.c(sorted[sorted.length - 1])} points. Every spin wins, and prizes go straight to your balance.</p></div>
        <div className="rounded-2xl border border-line bg-ink-800 p-4"><h3 className="mb-2 font-bold text-white">Latest winners</h3>
          {ev.recent.length ? <div className="flex flex-wrap gap-1.5">{ev.recent.map((x, i) => <span key={i} className="rounded-full border border-line bg-black/20 px-2.5 py-1 text-[12.5px]">{x.username} <b style={{ color: tier(x.prize)[1] }}>+{fmt.c(x.prize)}</b></span>)}</div> : <p className="text-[14px] text-muted">No spins yet — be the first!</p>}
        </div>
      </div>
    </div>
  );
}
