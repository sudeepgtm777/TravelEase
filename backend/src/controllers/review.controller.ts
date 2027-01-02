import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth.middleware';
import { ReviewModel } from '../models/review.model';
import { hasBookedTour } from '../services/booking.service';
import { AppError } from '../utils/appError';
import { listDocuments } from '../utils/listQuery';
import {
  createReviewSchema,
  updateReviewSchema,
} from '../validations/review.validation';
import * as factory from './handlerFactory';

// `tourId` is present when mounted under /tours/:tourId/reviews.
type TourParams = { tourId?: string };

export const getAllReviews: RequestHandler<TourParams> = async (req, res) => {
  const { tourId } = req.params;
  const { docs, total } = await listDocuments(
    ReviewModel,
    req.query,
    {
      filters: { rating: 'number', tour: 'id', user: 'id', createdAt: 'date' },
      selectable: ['review'],
      populate: {
        path: 'tour',
        select: 'name slug',
        options: { includeHidden: true },
      },
    },
    tourId ? { tour: tourId } : {},
  );
  factory.sendList(res, docs, total);
};

export const createReview: RequestHandler<TourParams> = async (req, res) => {
  const input = createReviewSchema.parse({
    ...req.body,
    tour: req.params.tourId ?? req.body?.tour,
  });
  const user = currentUser(req);

  if (!(await hasBookedTour(user.id, input.tour))) {
    throw new AppError(
      'You must purchase this tour before writing a review.',
      403,
    );
  }
  if (await ReviewModel.exists({ tour: input.tour, user: user._id })) {
    throw new AppError('The user has created the Review already!', 400);
  }

  const review = await ReviewModel.create({ ...input, user: user._id });
  factory.sendDocument(res, review, 201);
};

/** Lets people change their own reviews, and admins change any review. */
export const requireReviewOwner: RequestHandler<{ id: string }> = async (
  req,
  _res,
  next,
) => {
  const user = currentUser(req);
  if (user.role !== 'admin') {
    const owned = await ReviewModel.exists({
      _id: req.params.id,
      user: user._id,
    });
    if (!owned)
      throw new AppError('You can only change your own reviews.', 403);
  }
  next();
};

export const getReview = factory.getOne(ReviewModel);
export const updateReview = factory.updateOne(ReviewModel, updateReviewSchema);

/**
 * An admin hide keeps the review for its author. The author can still delete
 * their own review, and that removes it for everyone.
 */
export const deleteReview: RequestHandler<{ id: string }> = async (req, res) => {
  const user = currentUser(req);
  if (user.role === 'admin') {
    const review = await ReviewModel.findById(req.params.id);
    if (!review) throw new AppError('No document found with Id!!', 404);
    review.hidden = true;
    await review.save({ validateModifiedOnly: true });
    res.status(200).json({ status: 'success', data: null });
    return;
  }

  const review = await ReviewModel.findOneAndDelete({
    _id: req.params.id,
    user: user._id,
  });
  if (!review) throw new AppError('No document found with Id!!', 404);
  res.status(200).json({ status: 'success', data: null });
};
