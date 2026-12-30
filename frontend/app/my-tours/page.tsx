import type { Metadata } from 'next';
import TourOverview from '@/components/tours/TourOverview';
import { requireUser } from '@/lib/server/session';
import { getMyTours } from '@/lib/server/tours';

export const metadata: Metadata = { title: 'My Tours' };

export default async function MyToursPage() {
  await requireUser('/my-tours');
  return <TourOverview tours={await getMyTours()} />;
}
