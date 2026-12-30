import {
  formatMonth,
  formatRupees,
  formatShort,
  plural,
} from '@/lib/format';
import type { Overview } from '@/lib/types';

interface RevenueChartProps {
  months: Overview['revenueByMonth'];
}

export default function RevenueChart({ months }: RevenueChartProps) {
  const highest = Math.max(...months.map(({ revenue }) => revenue), 1);

  return (
    <ol className="flex h-56 gap-1 sm:gap-2">
      {months.map(({ month, revenue, bookings }) => {
        const label = formatMonth(month);
        const details = `${label}: ${formatRupees(revenue)}, ${plural(bookings, 'booking')}`;
        return (
          <li
            key={month}
            title={details}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 text-[10px] sm:text-xs"
          >
            <span className="sr-only">{details}</span>
            <span
              aria-hidden
              className="flex w-full flex-1 flex-col items-center justify-end gap-1"
            >
              {revenue > 0 && (
                <span className="tabular-nums">{formatShort(revenue)}</span>
              )}
              <span
                className="bg-primary min-h-0.5 w-full rounded-t-sm"
                // Leaves room for the number above the highest bar.
                style={{ height: `${(revenue / highest) * 88}%` }}
              />
            </span>
            <span aria-hidden className="text-muted-foreground">
              {label.split(' ')[0]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
