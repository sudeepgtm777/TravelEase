import { Router } from 'express';
import * as recommendations from '../controllers/recommendation.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.use(protect);

router.get('/', recommendations.getRecommendations);
router.get('/page', recommendations.getRecommendationsPage);
router.get('/stats', recommendations.getUserBookingStats);

export default router;
