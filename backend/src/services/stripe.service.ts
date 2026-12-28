import Stripe from 'stripe';
import { env } from '../config/env';
import { AppError } from '../utils/appError';

let client: Stripe | undefined;

export function getStripe(): Stripe {
  if (!client) {
    if (!env.STRIPE_SECRET_KEY) {
      throw new AppError('Payments are not set up on this server.', 503);
    }
    client = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return client;
}
