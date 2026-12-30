import type { Express } from 'express';
import { apiLimiter } from '../middleware/rateLimiter.middleware';
import adminRoutes from '../routes/admin.routes';
import bookingRoutes from '../routes/booking.routes';
import chatbotRoutes from '../routes/chatbot.routes';
import recommendationRoutes from '../routes/recommendation.routes';
import reviewRoutes from '../routes/review.routes';
import tourRoutes from '../routes/tour.routes';
import userRoutes from '../routes/user.routes';

export const registerRoutes = (app: Express) => {
  app.use('/api', apiLimiter);

  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/tours', tourRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/reviews', reviewRoutes);
  app.use('/api/v1/bookings', bookingRoutes);
  app.use('/api/v1/recommendations', recommendationRoutes);
  app.use('/api/v1/chat', chatbotRoutes);
};
