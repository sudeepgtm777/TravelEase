import { EyeOffIcon, PlusIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Page from '@/components/layout/Page';
import DataTable from '@/components/shared/DataTable';
import Filters from '@/components/shared/Filters';
import Pagination from '@/components/shared/Pagination';
import TourActions from '@/components/tours/TourActions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRupees, plural } from '@/lib/format';
import { tourPhotoUrl } from '@/lib/photos';
import {
  getPage,
  PAGE_SIZE,
  readFilters,
  readPage,
} from '@/lib/server/lists';
import { requireAdmin } from '@/lib/server/session';
import { DIFFICULTIES, type Tour } from '@/lib/types';

export const metadata: Metadata = { title: 'Tours' };

export default async function ToursPage({ searchParams }: PageProps<'/tours'>) {
  await requireAdmin('/tours');
  const params = await searchParams;
  const filters = readFilters(params, ['search', 'secretTour', 'difficulty']);
  const page = readPage(params);
  const { items, total } = await getPage<Tour>('/admin/tours', filters, page);

  return (
    <Page
      title="Tours"
      actions={
        <Button size="sm" asChild>
          <Link href="/tours/new">
            <PlusIcon />
            Add tour
          </Link>
        </Button>
      }
    >
      <Filters
        path="/tours"
        searchHint="Search by name"
        values={filters}
        selects={[
          {
            name: 'secretTour',
            all: 'Visible and hidden',
            options: [
              { value: 'false', label: 'Visible' },
              { value: 'true', label: 'Hidden' },
            ],
          },
          {
            name: 'difficulty',
            all: 'Any difficulty',
            options: DIFFICULTIES.map((value) => ({ value, label: value })),
          },
        ]}
      />
      <DataTable
        headings={[
          'Tour',
          'Price',
          'Length',
          'Difficulty',
          'Rating',
          'Status',
          '',
        ]}
        empty="No tours found."
        rows={items.map((tour) => ({
          key: tour._id,
          cells: [
            <Link
              key="tour"
              href={`/tours/${tour._id}`}
              className="flex items-center gap-3 font-medium hover:underline"
            >
              <img
                src={tourPhotoUrl(tour.imageCover)}
                alt=""
                loading="lazy"
                className="bg-muted h-10 w-15 shrink-0 rounded object-cover"
              />
              {tour.name}
            </Link>,
            formatRupees(tour.price),
            plural(tour.duration, 'day'),
            <span key="difficulty" className="capitalize">
              {tour.difficulty}
            </span>,
            `${tour.ratingsAverage} (${tour.ratingsQuantity})`,
            tour.secretTour ? (
              <Badge key="status" variant="outline">
                <EyeOffIcon />
                Hidden
              </Badge>
            ) : (
              <Badge key="status" variant="secondary">
                Visible
              </Badge>
            ),
            <TourActions key="actions" tour={tour} />,
          ],
        }))}
      />
      <Pagination
        path="/tours"
        filters={filters}
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
      />
    </Page>
  );
}
