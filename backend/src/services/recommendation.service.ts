import type { Types } from 'mongoose';
import { BookingModel } from '../models/booking.model';
import { TourModel, type Tour, type TourDocument } from '../models/tour.model';
import { UserModel } from '../models/user.model';

export interface Recommendation {
  tour: TourDocument;
  similarity: number;
  reason: string;
}

type ToursByUser = Map<string, Set<string>>;

const SIMILAR_USER_THRESHOLD = 0.1;
const MAX_SIMILAR_USERS = 3;
const MAX_TOURS_PER_SIMILAR_USER = 2;

const REGION_KEYWORDS = [
  'kathmandu',
  'pokhara',
  'chitwan',
  'lumbini',
  'everest',
  'annapurna',
];

const TYPE_KEYWORDS = [
  'trek',
  'trekking',
  'hiking',
  'adventure',
  'cultural',
  'heritage',
  'nature',
  'wildlife',
  'safari',
  'temple',
  'monastery',
  'spiritual',
  'mountain',
  'hill',
  'lake',
  'national park',
  'jungle',
];

/** Jaccard index: size of the overlap divided by size of the union. */
export function jaccardSimilarity<T>(a: Set<T>, b: Set<T>): number {
  const union = new Set([...a, ...b]).size;
  if (union === 0) return 0;
  return [...a].filter((item) => b.has(item)).length / union;
}

type FeatureSource = Pick<
  Tour,
  | 'name'
  | 'summary'
  | 'difficulty'
  | 'duration'
  | 'maxGroupSize'
  | 'price'
  | 'ratingsAverage'
  | 'startLocation'
>;

/** Describes a tour as a set of tags that can be compared with other tours. */
export function extractTourFeatures(tour: FeatureSource): Set<string> {
  const features = new Set<string>();

  if (tour.difficulty) features.add(`difficulty:${tour.difficulty}`);

  if (tour.duration) {
    if (tour.duration <= 3) features.add('duration:short');
    else if (tour.duration <= 7) features.add('duration:medium');
    else features.add('duration:long');
  }

  if (tour.maxGroupSize <= 10) features.add('group:small');
  else if (tour.maxGroupSize <= 20) features.add('group:medium');
  else features.add('group:large');

  if (tour.price < 1000) features.add('price:budget');
  else if (tour.price < 3000) features.add('price:moderate');
  else features.add('price:luxury');

  if (tour.ratingsAverage >= 4.5) features.add('rating:excellent');
  else if (tour.ratingsAverage >= 4.0) features.add('rating:good');
  else features.add('rating:average');

  const location = tour.startLocation?.description?.toLowerCase();
  if (location) {
    features.add(`location:${location}`);
    for (const keyword of REGION_KEYWORDS) {
      if (location.includes(keyword)) features.add(`region:${keyword}`);
    }
  }

  const content = `${tour.summary || ''} ${tour.name || ''}`.toLowerCase();
  for (const type of TYPE_KEYWORDS) {
    if (content.includes(type)) features.add(`type:${type}`);
  }

  return features;
}

const bySimilarity = (a: Recommendation, b: Recommendation) =>
  b.similarity - a.similarity;

/** Loads every booking once, instead of querying again for each user. */
async function loadToursByUser(): Promise<ToursByUser> {
  const bookings = await BookingModel.aggregate<{
    user: Types.ObjectId;
    tour: Types.ObjectId;
  }>([{ $project: { user: 1, tour: 1, _id: 0 } }]);

  const toursByUser: ToursByUser = new Map();
  for (const { user, tour } of bookings) {
    const key = String(user);
    const tours = toursByUser.get(key) ?? new Set<string>();
    toursByUser.set(key, tours.add(String(tour)));
  }
  return toursByUser;
}

const toursBookedBy = (toursByUser: ToursByUser, userId: string) =>
  toursByUser.get(userId) ?? new Set<string>();

export async function getPopularTours(
  limit: number,
  reason = 'Popular among travelers',
): Promise<Recommendation[]> {
  const tours = await TourModel.find()
    .sort({ ratingsAverage: -1, ratingsQuantity: -1 })
    .limit(limit);
  return tours.map((tour) => ({ tour, similarity: 0, reason }));
}

/** Tours that resemble the ones this user has booked. */
async function recommendByContent(
  booked: Set<string>,
  limit: number,
): Promise<Recommendation[]> {
  const bookedTours = await TourModel.find(
    { _id: { $in: [...booked] } },
    null,
    { includeHidden: true },
  );
  const preferences = new Set(
    bookedTours.flatMap((tour) => [...extractTourFeatures(tour)]),
  );

  if (preferences.size === 0) return getPopularTours(limit, 'Popular tour');

  const candidates = await TourModel.find({ _id: { $nin: [...booked] } });

  return candidates
    .map((tour) => {
      const similarity = jaccardSimilarity(
        preferences,
        extractTourFeatures(tour),
      );
      return {
        tour,
        similarity,
        reason: `${Math.round(similarity * 100)}% match with your preferences`,
      };
    })
    .filter(({ similarity }) => similarity > 0)
    .sort(bySimilarity)
    .slice(0, limit);
}

/** Tours booked by users whose booking history overlaps with this user's. */
async function recommendByCollaboration(
  userId: string,
  toursByUser: ToursByUser,
  limit: number,
): Promise<Recommendation[]> {
  const booked = toursBookedBy(toursByUser, userId);
  if (booked.size === 0) return [];

  const others = await UserModel.find({ _id: { $ne: userId } }).select('_id');

  const similarUsers = others
    .map((other) => {
      const tours = toursBookedBy(toursByUser, other.id);
      return { tours, similarity: jaccardSimilarity(booked, tours) };
    })
    .filter(
      ({ tours, similarity }) =>
        tours.size > 0 && similarity >= SIMILAR_USER_THRESHOLD,
    )
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, MAX_SIMILAR_USERS);

  const picks = similarUsers.flatMap(({ tours, similarity }) =>
    [...tours]
      .filter((tourId) => !booked.has(tourId))
      .slice(0, MAX_TOURS_PER_SIMILAR_USER)
      .map((tourId) => ({ tourId, similarity })),
  );

  const tours = await TourModel.find({
    _id: { $in: picks.map(({ tourId }) => tourId) },
  });
  const tourById = new Map(tours.map((tour) => [tour.id as string, tour]));

  return picks
    .flatMap(({ tourId, similarity }) => {
      const tour = tourById.get(tourId);
      if (!tour) return [];
      const percent = Math.round(similarity * 100);
      return {
        tour,
        similarity,
        reason: `Users with similar taste also booked this (${percent}% similarity)`,
      };
    })
    .sort(bySimilarity)
    .slice(0, limit);
}

export async function getRecommendations(userId: string) {
  const toursByUser = await loadToursByUser();
  const booked = toursBookedBy(toursByUser, userId);

  const [contentBased, collaborative] = await Promise.all([
    recommendByContent(booked, 6),
    recommendByCollaboration(userId, toursByUser, 4),
  ]);
  return { contentBased, collaborative };
}

/** Includes tours that were hidden after this user booked them. */
export async function getBookedTours(userId: string): Promise<TourDocument[]> {
  const tourIds = await BookingModel.distinct('tour', { user: userId });
  return TourModel.find({ _id: { $in: tourIds } }, null, {
    includeHidden: true,
  });
}

const countBy = (tours: Tour[], label: (tour: Tour) => string) => {
  const counts: Record<string, number> = {};
  for (const tour of tours) {
    counts[label(tour)] = (counts[label(tour)] ?? 0) + 1;
  }
  return counts;
};

export async function getBookingStats(userId: string) {
  const tours = await getBookedTours(userId);

  return {
    totalBookings: tours.length,
    preferences: {
      difficulty: countBy(tours, (tour) => tour.difficulty),
      priceRange: countBy(tours, ({ price }) => {
        if (price < 1000) return 'Budget';
        return price < 3000 ? 'Moderate' : 'Luxury';
      }),
      duration: countBy(tours, ({ duration }) => {
        if (duration <= 3) return 'Short';
        return duration <= 7 ? 'Medium' : 'Long';
      }),
    },
    recentBookings: tours.slice(-3),
  };
}
