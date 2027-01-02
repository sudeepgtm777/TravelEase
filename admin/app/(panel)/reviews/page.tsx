import type { Metadata } from 'next';
import Page from '@/components/layout/Page';
import DeleteReviewButton from '@/components/reviews/DeleteReviewButton';
import DataTable from '@/components/shared/DataTable';
import Filters from '@/components/shared/Filters';
import Pagination from '@/components/shared/Pagination';
import Person from '@/components/shared/Person';
import { formatDate } from '@/lib/format';
import {
  getPage,
  getTourOptions,
  PAGE_SIZE,
  readFilters,
  readPage,
} from '@/lib/server/lists';
import { requireAdmin } from '@/lib/server/session';
import type { Review } from '@/lib/types';

export const metadata: Metadata = { title: 'Reviews' };

export default async function ReviewsPage({
  searchParams,
}: PageProps<'/reviews'>) {
  await requireAdmin('/reviews');
  const params = await searchParams;
  const filters = readFilters(params, ['tour', 'rating']);
  const page = readPage(params);
  const [{ items, total }, tours] = await Promise.all([
    getPage<Review>('/reviews', filters, page),
    getTourOptions(),
  ]);

  return (
    <Page title="Reviews">
      <Filters
        path="/reviews"
        values={filters}
        selects={[
          {
            name: 'tour',
            all: 'All tours',
            options: tours.map(({ _id, name }) => ({
              value: _id,
              label: name,
            })),
          },
          {
            name: 'rating',
            all: 'Any rating',
            options: ['5', '4', '3', '2', '1'].map((stars) => ({
              value: stars,
              label: `${stars} out of 5`,
            })),
          },
        ]}
      />
      <DataTable
        headings={['Written by', 'Tour', 'Rating', 'Review', 'Date', '']}
        empty="No reviews found."
        rows={items.map((review) => ({
          key: review._id,
          cells: [
            <Person key="person" person={review.user} />,
            review.tour?.name ?? 'Deleted tour',
            `${review.rating} / 5`,
            <p key="text" className="max-w-md min-w-56 whitespace-normal">
              {review.review}
              {review.hidden ? ' (hidden)' : ''}
            </p>,
            formatDate(review.createdAt),
            <DeleteReviewButton key="actions" review={review} />,
          ],
        }))}
      />
      <Pagination
        path="/reviews"
        filters={filters}
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
      />
    </Page>
  );
}
