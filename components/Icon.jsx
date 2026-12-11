import icons from '@/lib/icons.json';
export default function Icon({ name, className = 'h-4 w-4' }) {
  const d = icons[name];
  if (!d) return null;
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d={d} /></svg>;
}
