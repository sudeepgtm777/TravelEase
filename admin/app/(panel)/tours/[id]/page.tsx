import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Page from '@/components/layout/Page';
import TourForm from '@/components/tours/TourForm';
import { BackendError, backendGet } from '@/lib/server/backend';
import { getGuides } from '@/lib/server/guides';
import { requireAdmin } from '@/lib/server/session';
import type { Tour } from '@/lib/types';

export const metadata: Metadata = { title: 'Edit tour' };

async function getTour(id: string): Promise<Tour> {
  try {
    const { data } = await backendGet<{ data: { data: Tour } }>(
      `/admin/tours/${encodeURIComponent(id)}`,
    );
    return data.data;
  } catch (error) {
    // 400 means the address holds something that is not an id.
    if (error instanceof BackendError && [400, 404].includes(error.status)) {
      notFound();
    }
    throw error;
  }
}

export default async function EditTourPage({
  params,
}: PageProps<'/tours/[id]'>) {
  const { id } = await params;
  await requireAdmin(`/tours/${encodeURIComponent(id)}`);
  const [tour, guides] = await Promise.all([getTour(id), getGuides()]);

  // Someone who guides this tour may have another role by now.
  const others = tour.guides.filter(
    (guide) => !guides.some(({ _id }) => _id === guide._id),
  );
  return (
    <Page title={tour.name}>
      <TourForm tour={tour} guides={[...guides, ...others]} />
    </Page>
  );
}
