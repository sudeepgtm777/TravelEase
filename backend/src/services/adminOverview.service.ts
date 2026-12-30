import { BookingModel } from '../models/booking.model';
import { ReviewModel } from '../models/review.model';
import { TourModel } from '../models/tour.model';
import { UserModel } from '../models/user.model';

const TIME_ZONE = 'Asia/Kathmandu';
const MONTHS_SHOWN = 12;

const monthInNepal = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
});

/** The latest months as "2026-01", oldest first, ending with this month. */
function recentMonths(now: Date): string[] {
  const [year, month] = monthInNepal.format(now).split('-').map(Number);
  return Array.from({ length: MONTHS_SHOWN }, (_, index) =>
    new Date(Date.UTC(year, month - MONTHS_SHOWN + index, 1))
      .toISOString()
      .slice(0, 7),
  );
}

export async function getOverview(now = new Date()) {
  const months = recentMonths(now);

  const [tours, hiddenTours, users, reviews, bookings, byMonth, topTours, latest] =
    await Promise.all([
      TourModel.countDocuments({}, { includeHidden: true }),
      TourModel.countDocuments({ secretTour: true }, { includeHidden: true }),
      UserModel.countDocuments(),
      ReviewModel.countDocuments(),
      BookingModel.countDocuments(),
      BookingModel.aggregate<{ _id: string; revenue: number; count: number }>([
        { $match: { paid: { $ne: false } } },
        {
          $group: {
            _id: {
              $dateToString: {
                date: '$createdAt',
                format: '%Y-%m',
                timezone: TIME_ZONE,
              },
            },
            revenue: { $sum: '$price' },
            count: { $sum: 1 },
          },
        },
      ]),
      BookingModel.aggregate<{ _id: string; name: string; bookings: number }>([
        { $group: { _id: '$tour', bookings: { $sum: 1 } } },
        { $sort: { bookings: -1, _id: 1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: TourModel.collection.name,
            localField: '_id',
            foreignField: '_id',
            as: 'tour',
          },
        },
        {
          $project: {
            bookings: 1,
            name: { $ifNull: [{ $first: '$tour.name' }, 'Deleted tour'] },
          },
        },
      ]),
      BookingModel.find().sort({ createdAt: -1 }).limit(6),
    ]);

  const monthly = new Map(byMonth.map((row) => [row._id, row]));
  return {
    totals: {
      tours,
      hiddenTours,
      users,
      reviews,
      bookings,
      revenue: byMonth.reduce((sum, row) => sum + row.revenue, 0),
    },
    revenueByMonth: months.map((month) => ({
      month,
      revenue: monthly.get(month)?.revenue ?? 0,
      bookings: monthly.get(month)?.count ?? 0,
    })),
    topTours,
    latestBookings: latest,
  };
}
