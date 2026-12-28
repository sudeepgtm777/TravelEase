import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth.middleware';
import * as recommendationService from '../services/recommendation.service';

export const getRecommendations: RequestHandler = async (req, res) => {
  const [{ contentBased, collaborative }, popular] = await Promise.all([
    recommendationService.getRecommendations(currentUser(req).id),
    recommendationService.getPopularTours(4),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      contentBased,
      collaborative,
      popular,
      totalRecommendations: contentBased.length + collaborative.length,
    },
  });
};

/** Everything the recommendations page shows, in one request. */
export const getRecommendationsPage: RequestHandler = async (req, res) => {
  const userId = currentUser(req).id;
  const [{ contentBased, collaborative }, bookingHistory] = await Promise.all([
    recommendationService.getRecommendations(userId),
    recommendationService.getBookedTours(userId),
  ]);

  const personalised = contentBased.length + collaborative.length > 0;
  const popular = personalised
    ? []
    : await recommendationService.getPopularTours(8);

  res.status(200).json({
    status: 'success',
    data: { contentBased, collaborative, popular, bookingHistory },
  });
};

export const getUserBookingStats: RequestHandler = async (req, res) => {
  const data = await recommendationService.getBookingStats(currentUser(req).id);
  res.status(200).json({ status: 'success', data });
};
