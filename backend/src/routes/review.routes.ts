import { Router } from 'express';
import * as reviews from '../controllers/review.controller';
import { protect, restrictTo } from '../middleware/auth.middleware';

const router = Router({ mergeParams: true });

router.use(protect);

router
  .route('/')
  .get(reviews.getAllReviews)
  .post(restrictTo('user'), reviews.createReview);

router.post('/submitReview', restrictTo('user'), reviews.createReview);

router
  .route('/:id')
  .get(reviews.getReview)
  .patch(
    restrictTo('user', 'admin'),
    reviews.requireReviewOwner,
    reviews.updateReview,
  )
  .delete(
    restrictTo('user', 'admin'),
    reviews.requireReviewOwner,
    reviews.deleteReview,
  );

export default router;
