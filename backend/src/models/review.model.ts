import {
  Schema,
  model,
  type HydratedDocument,
  type Query,
  type Types,
} from 'mongoose';
import { TourModel } from './tour.model';

export interface Review {
  review: string;
  rating: number;
  createdAt: Date;
  /** Set when an admin removes the review from the website. */
  hidden: boolean;
  tour: Types.ObjectId;
  user: Types.ObjectId;
}

export type ReviewDocument = HydratedDocument<Review>;

const reviewSchema = new Schema<Review>(
  {
    review: {
      type: String,
      required: [true, 'There must be a review!!!'],
    },
    rating: { type: Number, min: 1, max: 5 },
    createdAt: { type: Date, default: Date.now },
    hidden: { type: Boolean, default: false },
    tour: {
      type: Schema.Types.ObjectId,
      ref: 'Tour',
      required: [true, 'Review must be associated with tour'],
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Review must be associated with user'],
    },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

reviewSchema.index({ tour: 1, user: 1 }, { unique: true });

reviewSchema.pre(/^find/, function (this: Query<unknown, Review>) {
  this.populate({ path: 'user', select: 'photo name' });
});

/** Recalculates the rating shown on a tour from its reviews. */
export async function updateTourRatings(tourId: Types.ObjectId) {
  const [stats] = await ReviewModel.aggregate<{
    count: number;
    average: number;
  }>([
    { $match: { tour: tourId, hidden: { $ne: true } } },
    {
      $group: {
        _id: '$tour',
        count: { $sum: 1 },
        average: { $avg: '$rating' },
      },
    },
  ]);

  await TourModel.updateOne(
    { _id: tourId },
    {
      ratingsQuantity: stats?.count ?? 0,
      ratingsAverage: stats?.average ?? 4.5,
    },
  );
}

reviewSchema.post('save', async function () {
  await updateTourRatings(this.tour);
});

reviewSchema.post(
  /^findOneAnd/,
  async function (review: ReviewDocument | null) {
    if (review) await updateTourRatings(review.tour);
  },
);

/** Public tour pages hide admin-removed reviews, except from their author. */
export const tourReviewPopulate = (viewerId?: string) => ({
  path: 'reviews',
  match: viewerId
    ? { $or: [{ hidden: { $ne: true } }, { user: viewerId }] }
    : { hidden: { $ne: true } },
  options: { sort: { createdAt: -1 as const } },
});

export const ReviewModel = model<Review>('Review', reviewSchema);
