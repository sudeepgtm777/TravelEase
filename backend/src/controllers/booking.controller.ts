import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth.middleware';
import { BookingModel } from '../models/booking.model';
import {
  cancelBooking,
  confirmCheckoutSession,
  createCheckoutSession,
  handleStripeEvent,
  hasBookedTour,
} from '../services/booking.service';
import { getBookedTours } from '../services/recommendation.service';
import {
  confirmBookingSchema,
  createBookingSchema,
  updateBookingSchema,
} from '../validations/booking.validation';
import * as factory from './handlerFactory';

type ByTour = RequestHandler<{ tourId: string }>;

export const getCheckoutSession: ByTour = async (req, res) => {
  const session = await createCheckoutSession(
    req.params.tourId,
    currentUser(req),
  );
  res.status(200).json({
    status: 'success',
    session: { id: session.id, url: session.url },
  });
};

export const confirmBooking: RequestHandler = async (req, res) => {
  const { sessionId } = confirmBookingSchema.parse(req.body ?? {});
  await confirmCheckoutSession(sessionId, currentUser(req).id);
  res.status(200).json({ status: 'success' });
};

/** Called by Stripe with a raw body, which the signature check needs. */
export const stripeWebhook: RequestHandler = async (req, res) => {
  await handleStripeEvent(req.body, req.get('stripe-signature') ?? '');
  res.status(200).json({ received: true });
};

export const checkIfUserBooked: ByTour = async (req, res) => {
  const booked = await hasBookedTour(currentUser(req).id, req.params.tourId);
  res.status(200).json(
    booked
      ? { status: 'success', message: 'You have booked this tour.' }
      : {
          status: 'fail',
          message: 'You must purchase this tour before writing a review.',
        },
  );
};

export const getMyTours: RequestHandler = async (req, res) => {
  factory.sendList(res, await getBookedTours(currentUser(req).id));
};

export const getAllBookings = factory.getAll(BookingModel, {
  filters: {
    tour: 'id',
    user: 'id',
    price: 'number',
    paid: 'boolean',
    createdAt: 'date',
  },
});
export const getBooking = factory.getOne(BookingModel);
export const createBooking = factory.createOne(
  BookingModel,
  createBookingSchema,
);
export const updateBooking = factory.updateOne(
  BookingModel,
  updateBookingSchema,
);

export const deleteBooking: RequestHandler<{ id: string }> = async (
  req,
  res,
) => {
  await cancelBooking(req.params.id);
  res.status(200).json({ status: 'success', data: null });
};
