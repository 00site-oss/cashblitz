import { AppProvider } from '@/components/AppProvider';
import SiteShell from '@/components/SiteShell';
export default function SiteLayout({ children }) {
  return <AppProvider><SiteShell>{children}</SiteShell></AppProvider>;
}
