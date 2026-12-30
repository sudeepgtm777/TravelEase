import type { Metadata } from 'next';
import Page from '@/components/layout/Page';
import TourForm from '@/components/tours/TourForm';
import { getGuides } from '@/lib/server/guides';
import { requireAdmin } from '@/lib/server/session';

export const metadata: Metadata = { title: 'Add tour' };

export default async function NewTourPage() {
  await requireAdmin('/tours/new');
  return (
    <Page title="Add tour">
      <TourForm guides={await getGuides()} />
    </Page>
  );
}
