import type { Metadata } from 'next';
import Link from 'next/link';
import PaidBadge from '@/components/bookings/PaidBadge';
import Page from '@/components/layout/Page';
import RevenueChart from '@/components/overview/RevenueChart';
import DataTable from '@/components/shared/DataTable';
import Person from '@/components/shared/Person';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatRupees, plural } from '@/lib/format';
import { backendGet } from '@/lib/server/backend';
import { requireAdmin } from '@/lib/server/session';
import type { Overview } from '@/lib/types';

export const metadata: Metadata = { title: 'Overview' };

export default async function OverviewPage() {
  await requireAdmin('/');
  const { data } = await backendGet<{ data: { data: Overview } }>(
    '/admin/overview',
  );
  const { totals, revenueByMonth, topTours, latestBookings } = data.data;

  const cards = [
    {
      label: 'Revenue',
      value: formatRupees(totals.revenue),
      note: 'From paid bookings',
      href: '/bookings?paid=true',
    },
    {
      label: 'Bookings',
      value: totals.bookings.toLocaleString('en-US'),
      note: 'Paid and unpaid',
      href: '/bookings',
    },
    {
      label: 'Tours',
      value: totals.tours.toLocaleString('en-US'),
      note: `${totals.hiddenTours} hidden from the website`,
      href: '/tours',
    },
    {
      label: 'Users',
      value: totals.users.toLocaleString('en-US'),
      note: 'Active accounts',
      href: '/users?active=true',
    },
    {
      label: 'Reviews',
      value: totals.reviews.toLocaleString('en-US'),
      note: 'Written by travelers',
      href: '/reviews',
    },
  ];

  return (
    <Page title="Overview">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map(({ label, value, note, href }) => (
          <Link key={label} href={href}>
            <Card className="from-primary/5 to-card hover:border-ring h-full gap-1 bg-gradient-to-t py-5 shadow-xs transition-colors">
              <CardHeader className="px-5">
                <CardDescription>{label}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground px-5 text-xs">
                {note}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="py-5 xl:col-span-2">
          <CardHeader className="px-5">
            <CardTitle>Revenue by month</CardTitle>
            <CardDescription>Paid bookings, last 12 months</CardDescription>
          </CardHeader>
          <CardContent className="px-5">
            <RevenueChart months={revenueByMonth} />
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardHeader className="px-5">
            <CardTitle>Most booked tours</CardTitle>
          </CardHeader>
          <CardContent className="px-5">
            <ol className="grid gap-3 text-sm">
              {topTours.map((tour) => (
                <li key={tour._id} className="flex justify-between gap-3">
                  <span className="truncate">{tour.name}</span>
                  <span className="text-muted-foreground shrink-0">
                    {plural(tour.bookings, 'booking')}
                  </span>
                </li>
              ))}
              {topTours.length === 0 && (
                <li className="text-muted-foreground">No bookings yet.</li>
              )}
            </ol>
          </CardContent>
        </Card>
      </div>

      <h2 className="mt-2 font-semibold">Latest bookings</h2>
      <DataTable
        headings={['Customer', 'Tour', 'Price', 'Status', 'Date']}
        empty="No bookings yet."
        rows={latestBookings.map((booking) => ({
          key: booking._id,
          cells: [
            <Person key="person" person={booking.user} />,
            booking.tour?.name ?? 'Deleted tour',
            formatRupees(booking.price),
            <PaidBadge key="paid" paid={booking.paid} />,
            formatDate(booking.createdAt),
          ],
        }))}
      />
    </Page>
  );
}
