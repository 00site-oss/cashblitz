import './globals.css';
export const metadata = {
  title: 'CashBlitz — Get paid for surveys, apps & games',
  description: 'Earn points for simple online tasks and cash out to PayPal, crypto or gift cards from just $1.'
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#000000' };
export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
