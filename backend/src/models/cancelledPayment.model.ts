import { Schema, model } from 'mongoose';

/**
 * Payments whose booking an admin deleted. Without this, the booking would come
 * back when the customer reopens the confirmation page or Stripe repeats its
 * webhook.
 */
const cancelledPaymentSchema = new Schema({
  stripeSessionId: { type: String, required: true, unique: true },
  cancelledAt: { type: Date, default: Date.now },
});

export const CancelledPaymentModel = model(
  'CancelledPayment',
  cancelledPaymentSchema,
);
