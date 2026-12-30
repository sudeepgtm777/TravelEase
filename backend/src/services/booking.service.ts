import type Stripe from 'stripe';
import { env } from '../config/env';
import { BookingModel } from '../models/booking.model';
import { CancelledPaymentModel } from '../models/cancelledPayment.model';
import { TourModel } from '../models/tour.model';
import type { UserDocument } from '../models/user.model';
import { AppError } from '../utils/appError';
import logger from '../utils/logger';
import { getStripe } from './stripe.service';

export async function createCheckoutSession(
  tourId: string,
  user: UserDocument,
): Promise<Stripe.Checkout.Session> {
  const tour = await TourModel.findById(tourId);
  if (!tour) throw new AppError('No document found with Id!!', 404);

  return getStripe().checkout.sessions.create({
    allowed_payment_method_types: ['card'],
    mode: 'payment',
    // Stripe replaces the placeholder with the id of this session.
    success_url: `${env.FRONTEND_URL}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.FRONTEND_URL}/tour/${tour.slug}`,
    customer_email: user.email,
    client_reference_id: tour.id,
    metadata: { tourId: tour.id, userId: user.id },
    line_items: [
      {
        price_data: {
          currency: 'npr',
          product_data: {
            name: `${tour.name} Tour`,
            description: tour.summary,
            images: [`${env.FRONTEND_URL}/img/payment.jpg`],
          },
          unit_amount: Math.round(tour.price * 100),
        },
        quantity: 1,
      },
    ],
  });
}

/**
 * Records the booking for a checkout session that Stripe says is paid.
 *
 * The return page and the webhook both call this, in any order and possibly at
 * the same moment, so it must be safe to run more than once per session.
 * Returns false when the session is not paid, or an admin deleted its booking.
 */
export async function recordPaidSession(
  session: Stripe.Checkout.Session,
): Promise<boolean> {
  if (session.payment_status !== 'paid') return false;

  const { tourId, userId } = session.metadata ?? {};
  if (!tourId || !userId || session.amount_total === null) {
    logger.warn(`Ignoring checkout session ${session.id}: not a tour booking`);
    return false;
  }

  if (await wasCancelled(session.id)) return false;

  try {
    await BookingModel.updateOne(
      { stripeSessionId: session.id },
      {
        $setOnInsert: {
          tour: tourId,
          user: userId,
          price: session.amount_total / 100,
          paid: true,
        },
      },
      { upsert: true },
    );
  } catch (error) {
    // The other caller inserted the same session first.
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  return true;
}

/** Confirms a payment for the user who just came back from Stripe. */
export async function confirmCheckoutSession(
  sessionId: string,
  userId: string,
) {
  let session: Stripe.Checkout.Session;
  try {
    session = await getStripe().checkout.sessions.retrieve(sessionId);
  } catch (error) {
    if ((error as { statusCode?: number }).statusCode === 404) {
      throw new AppError('We could not find that payment.', 404);
    }
    throw error;
  }

  if (session.metadata?.userId !== userId) {
    throw new AppError('This payment belongs to a different account.', 403);
  }
  if (await wasCancelled(session.id)) {
    throw new AppError('This booking was cancelled. Please contact us.', 410);
  }
  if (!(await recordPaidSession(session))) {
    throw new AppError('This payment has not been completed.', 402);
  }
}

export async function handleStripeEvent(payload: Buffer, signature: string) {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new AppError('The Stripe webhook is not set up on this server.', 503);
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      payload,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    throw new AppError('Invalid Stripe signature', 400);
  }

  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded'
  ) {
    await recordPaidSession(event.data.object);
  }
}

const wasCancelled = async (stripeSessionId: string) =>
  (await CancelledPaymentModel.exists({ stripeSessionId })) !== null;

/** Deletes a booking for good. The customer's payment is not refunded. */
export async function cancelBooking(id: string) {
  const booking = await BookingModel.findById(id);
  if (!booking) throw new AppError('No document found with Id!!', 404);

  const { stripeSessionId } = booking;
  if (stripeSessionId) {
    await CancelledPaymentModel.updateOne(
      { stripeSessionId },
      { $setOnInsert: { stripeSessionId } },
      { upsert: true },
    );
  }
  await BookingModel.deleteOne({ _id: booking._id });
}

export async function hasBookedTour(userId: string, tourId: string) {
  const booking = await BookingModel.exists({
    user: userId,
    tour: tourId,
    paid: true,
  });
  return booking !== null;
}
