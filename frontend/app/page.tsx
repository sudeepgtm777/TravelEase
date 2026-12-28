import type { Metadata } from 'next';
import TourOverview from '@/components/tours/TourOverview';
import { getCurrentUser } from '@/lib/server/session';
import { getTours } from '@/lib/server/tours';

export const metadata: Metadata = { title: 'All Tours' };

export default async function HomePage() {
  const [tours, user] = await Promise.all([getTours(), getCurrentUser()]);
  return <TourOverview tours={tours} isAdmin={user?.role === 'admin'} />;
}
