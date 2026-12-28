import { z } from 'zod';
import { numeric, objectId } from './common.validation';

const review = z
  .string({ error: 'There must be a review!!!' })
  .trim()
  .min(1, 'There must be a review!!!');

const rating = numeric('Rating').pipe(
  z
    .number()
    .min(1, 'Please select a rating from 1 to 5')
    .max(5, 'Please select a rating from 1 to 5'),
);

// There is no `user` field: the author is always the logged-in user.
export const createReviewSchema = z.object({
  tour: objectId('tour'),
  review,
  rating,
});

export const updateReviewSchema = z.object({
  review: review.optional(),
  rating: rating.optional(),
});
