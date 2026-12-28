import compression from 'compression';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { corsOptions } from '../config/cors';
import { env, isProduction } from '../config/env';
import { PUBLIC_DIR } from '../config/paths';
import { stripeWebhook } from '../controllers/booking.controller';
import {
  globalErrorHandler,
  notFoundHandler,
} from '../middleware/error.middleware';
import logger from '../utils/logger';
import { registerRoutes } from './registerRoutes';

export const createApp = (): Express => {
  const app = express();

  app.set('trust proxy', 1);
  // Express 5 defaults to a flat parser; filters such as price[gte]=500 need this.
  app.set('query parser', 'extended');

  if (isProduction && !env.PROXY_SHARED_SECRET) {
    logger.warn(
      'PROXY_SHARED_SECRET is not set: all website visitors will share one rate limit.',
    );
  }

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(compression());

  if (!isProduction) {
    app.use((req, _res, next) => {
      logger.debug(`${req.method} ${req.originalUrl}`);
      next();
    });
  }

  app.get('/health', (_req, res) => {
    const connected =
      mongoose.connection.readyState === mongoose.ConnectionStates.connected;
    res
      .status(connected ? 200 : 503)
      .json({ status: connected ? 'ok' : 'database unavailable' });
  });

  app.use(express.static(PUBLIC_DIR, { maxAge: '1d', index: false }));

  // Stripe signs the exact bytes it sends, so this must run before express.json().
  app.post(
    '/api/v1/bookings/webhook',
    express.raw({ type: 'application/json' }),
    stripeWebhook,
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  registerRoutes(app);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
};
