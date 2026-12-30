import type { Metadata } from 'next';
import BookingActions from '@/components/bookings/BookingActions';
import NewBookingButton from '@/components/bookings/NewBookingButton';
import PaidBadge from '@/components/bookings/PaidBadge';
import Page from '@/components/layout/Page';
import DataTable from '@/components/shared/DataTable';
import Filters from '@/components/shared/Filters';
import Pagination from '@/components/shared/Pagination';
import Person from '@/components/shared/Person';
import { formatDate, formatRupees } from '@/lib/format';
import {
  getPage,
  getTourOptions,
  PAGE_SIZE,
  readFilters,
  readPage,
} from '@/lib/server/lists';
import { requireAdmin } from '@/lib/server/session';
import type { Booking } from '@/lib/types';

export const metadata: Metadata = { title: 'Bookings' };

export default async function BookingsPage({
  searchParams,
}: PageProps<'/bookings'>) {
  await requireAdmin('/bookings');
  const params = await searchParams;
  const filters = readFilters(params, ['tour', 'paid', 'user']);
  const page = readPage(params);
  const [{ items, total }, tours] = await Promise.all([
    getPage<Booking>('/bookings', filters, page),
    getTourOptions(),
  ]);

  const selects = [
    {
      name: 'tour',
      all: 'All tours',
      options: tours.map(({ _id, name }) => ({ value: _id, label: name })),
    },
    {
      name: 'paid',
      all: 'Paid and unpaid',
      options: [
        { value: 'true', label: 'Paid' },
        { value: 'false', label: 'Not paid' },
      ],
    },
  ];
  // Only there after "Bookings" was clicked on the Users page.
  if (filters.user) {
    const label = items[0]?.user?.name ?? 'Chosen customer';
    selects.push({
      name: 'user',
      all: 'All customers',
      options: [{ value: filters.user, label }],
    });
  }

  return (
    <Page title="Bookings" actions={<NewBookingButton tours={tours} />}>
      <Filters path="/bookings" values={filters} selects={selects} />
      <p className="text-muted-foreground text-sm">
        Deleting a booking does not give the customer their money back. Refund
        the payment in Stripe first.
      </p>
      <DataTable
        headings={['Customer', 'Tour', 'Price', 'Status', 'Made', 'Date', '']}
        empty="No bookings found."
        rows={items.map((booking) => ({
          key: booking._id,
          cells: [
            <Person key="person" person={booking.user} />,
            booking.tour?.name ?? 'Deleted tour',
            formatRupees(booking.price),
            <PaidBadge key="paid" paid={booking.paid} />,
            booking.stripeSessionId ? 'On the website' : 'By hand',
            formatDate(booking.createdAt),
            <BookingActions key="actions" booking={booking} />,
          ],
        }))}
      />
      <Pagination
        path="/bookings"
        filters={filters}
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
      />
    </Page>
  );
}
