import {
  Schema,
  model,
  type HydratedDocument,
  type Query,
  type Types,
} from 'mongoose';

export interface Booking {
  tour: Types.ObjectId;
  user: Types.ObjectId;
  price: number;
  createdAt: Date;
  paid: boolean;
  /** Set for website bookings; bookings made by an admin have none. */
  stripeSessionId?: string;
}

export type BookingDocument = HydratedDocument<Booking>;

const bookingSchema = new Schema<Booking>({
  tour: {
    type: Schema.Types.ObjectId,
    ref: 'Tour',
    required: [true, 'Booking must be done with Tour!'],
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Booking must be done with User!'],
  },
  price: { type: Number, required: [true, 'Booking must have a price!'] },
  createdAt: { type: Date, default: Date.now },
  paid: { type: Boolean, default: true },
  stripeSessionId: String,
});

// One payment can only ever produce one booking.
bookingSchema.index(
  { stripeSessionId: 1 },
  {
    unique: true,
    partialFilterExpression: { stripeSessionId: { $type: 'string' } },
  },
);

bookingSchema.pre(/^find/, function (this: Query<unknown, Booking>) {
  // A booking still shows who and what it was for after either is switched off.
  this.populate({
    path: 'user',
    select: 'name email photo',
    options: { includeInactive: true },
  });
  this.populate({
    path: 'tour',
    select: 'name',
    options: { includeHidden: true },
  });
});

export const BookingModel = model<Booking>('Booking', bookingSchema);
