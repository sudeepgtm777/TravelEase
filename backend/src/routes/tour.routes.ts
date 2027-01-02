import { Router } from 'express';
import * as tours from '../controllers/tour.controller';
import { identify, protect, restrictTo } from '../middleware/auth.middleware';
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
router.get('/slug/:slug', identify, tours.getTourBySlug);

router.get('/', tours.getAllTours);
router.get('/:id', identify, tours.getTour);

export default router;
