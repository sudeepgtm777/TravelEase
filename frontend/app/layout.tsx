import type { Metadata } from 'next';
import { Lato } from 'next/font/google';
import type { CSSProperties, ReactNode } from 'react';
import { Toaster } from 'sonner';
import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';
import { getCurrentUser } from '@/lib/server/session';
import './globals.css';

const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '700'],
  style: ['normal', 'italic'],
  variable: '--font-lato',
});

// The header shows who is logged in, so no page can be rendered ahead of time.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'TravelEase', template: 'TravelEase | %s' },
  description:
    'Browse, book and review guided tours across Nepal, with recommendations based on your trips.',
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // If the API is down the page itself reports it; the header just shows a guest.
  const user = await getCurrentUser().catch((error: unknown) => {
    console.error('Could not load the current user:', error);
    return null;
  });

  return (
    <html lang="en" className={lato.variable}>
      <body>
        <Header user={user} />
        {children}
        <Footer />
        <Toaster
          position="top-center"
          offset={0}
          mobileOffset={0}
          style={{ '--width': '100vw' } as CSSProperties}
        />
      </body>
    </html>
  );
}
