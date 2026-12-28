import { z } from 'zod';
import { numeric, objectId } from './common.validation';

export const createBookingSchema = z.object({
  tour: objectId('tour'),
  user: objectId('user'),
  price: numeric('Price'),
  paid: z.boolean().optional(),
});

export const updateBookingSchema = createBookingSchema.partial();

export const confirmBookingSchema = z.object({
  sessionId: z
    .string({ error: 'A checkout session is required' })
    .regex(/^cs_[A-Za-z0-9_]+$/, 'Invalid checkout session'),
});
