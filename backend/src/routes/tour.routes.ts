import { Router } from 'express';
import * as tours from '../controllers/tour.controller';
import { protect, restrictTo } from '../middleware/auth.middleware';
import {
  resizeTourImages,
  uploadTourImages,
} from '../middleware/upload.middleware';
import reviewRoutes from './review.routes';

const router = Router();

router.use('/:tourId/reviews', reviewRoutes);

router.get('/top-5-cheap', tours.getTopTours);
router.get('/tour-stats', tours.getTourStats);
router.get(
  '/monthly-plan/:year',
  protect,
  restrictTo('admin', 'guide'),
  tours.getMonthlyPlan,
);
router.get(
  '/tours-within/:distance/center/:latlng/unit/:unit',
  tours.getToursWithin,
);
router.get('/distances/:latlng/unit/:unit', tours.getDistances);
router.get('/slug/:slug', tours.getTourBySlug);

router
  .route('/')
  .get(tours.getAllTours)
  .post(protect, restrictTo('admin'), tours.createTour);

router
  .route('/:id')
  .get(tours.getTour)
  .patch(
    protect,
    restrictTo('admin'),
    uploadTourImages,
    resizeTourImages,
    tours.updateTour,
  )
  .delete(protect, restrictTo('admin'), tours.deleteTour);

export default router;
