import { Outfit, DM_Sans } from 'next/font/google';
import Providers from '@/components/providers';
import './globals.css';

const outfit = Outfit({ subsets: ['latin'], weight: ['400', '600', '700', '800'], variable: '--font-outfit' });
const dmSans = DM_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-dm-sans' });

export const metadata = {
  title:       'Parleyz — Elevate Perspectives',
  description: 'Live 1v1 conversation platform. Pick a statement, take a stance, and talk in real-time.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${outfit.variable} ${dmSans.variable}`}>
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
