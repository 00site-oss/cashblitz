import './globals.css';
export const metadata = {
  title: 'CashBlitz — Get paid for surveys, apps & games',
  description: 'Earn points for simple online tasks and cash out to PayPal, crypto or gift cards from just $1.',
  icons: { icon: '/images/logo-cb-icon.png' }
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#161618' };
export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
