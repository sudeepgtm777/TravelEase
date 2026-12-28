import type { Metadata } from 'next';
import TourOverview from '@/components/tours/TourOverview';
import { requireUser } from '@/lib/server/session';
import { getMyTours } from '@/lib/server/tours';

export const metadata: Metadata = { title: 'My Tours' };

export default async function MyToursPage() {
  const user = await requireUser('/my-tours');
  const tours = await getMyTours();
  return <TourOverview tours={tours} isAdmin={user.role === 'admin'} />;
}
