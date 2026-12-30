import type { Metadata } from 'next';
import TourOverview from '@/components/tours/TourOverview';
import { getTours } from '@/lib/server/tours';

export const metadata: Metadata = { title: 'All Tours' };

export default async function HomePage() {
  return <TourOverview tours={await getTours()} />;
}
