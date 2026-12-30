import {
  Schema,
  model,
  type HydratedDocument,
  type Query,
  type Types,
} from 'mongoose';
import slugify from 'slugify';

export const DIFFICULTIES = ['easy', 'medium', 'difficult'] as const;
export const TOUR_TYPES = [
  'adventure',
  'cultural',
  'nature',
  'heritage',
  'trekking',
  'wildlife',
  'spiritual',
  'leisure',
] as const;

export interface GeoPoint {
  type: 'Point';
  coordinates: number[];
  address?: string;
  description?: string;
}

export interface ItineraryDay {
  day?: number;
  destination?: string;
  car?: string;
  overnight?: string;
  food?: string;
  accommodation?: string;
  journey?: string;
  leisureTime?: string;
  overnightStay?: string;
}

export interface Tour {
  name: string;
  slug: string;
  duration: number;
  maxGroupSize: number;
  difficulty: (typeof DIFFICULTIES)[number];
  ratingsAverage: number;
  ratingsQuantity: number;
  price: number;
  priceDiscount?: number;
  summary: string;
  description?: string;
  imageCover: string;
  images: string[];
  createdAt: Date;
  startDates: Date[];
  secretTour: boolean;
  startLocation?: GeoPoint;
  locations: (GeoPoint & { day?: number })[];
  guides: Types.ObjectId[];
  itinerary: ItineraryDay[];
  tags: string[];
  tourType?: (typeof TOUR_TYPES)[number];
}

export type TourDocument = HydratedDocument<Tour>;

export const slugFor = (name: string) => slugify(name, { lower: true });

const pointFields = {
  type: { type: String, default: 'Point', enum: ['Point'] },
  coordinates: [Number],
  address: String,
  description: String,
};

const tourSchema = new Schema<Tour>(
  {
    name: {
      type: String,
      required: [true, 'A tour must have a Name!!'],
      unique: true,
      trim: true,
      minlength: [8, 'A tour must have more or equal to 8 characters!!'],
      maxlength: [40, 'A tour must have less or equal to 40 characters!!'],
    },
    slug: String,
    duration: {
      type: Number,
      required: [true, 'A tour must have duration!!'],
    },
    maxGroupSize: {
      type: Number,
      required: [true, 'A tour must have a Group Size!!'],
    },
    difficulty: {
      type: String,
      required: [true, 'A tour must have difficulty!!'],
      enum: {
        values: DIFFICULTIES,
        message: 'Difficulty is either easy, medium or difficult',
      },
    },
    ratingsAverage: {
      type: Number,
      default: 4.5,
      min: [1, 'Rating must be above 1.0'],
      max: [5, 'Rating must be below 5.0'],
      set: (val: number) => Math.round(val * 10) / 10,
    },
    ratingsQuantity: { type: Number, default: 0 },
    price: { type: Number, required: [true, 'A tour must have a Price!!'] },
    priceDiscount: {
      type: Number,
      validate: {
        validator(this: Tour, val: number) {
          return val < this.price;
        },
        message: 'Discount price ({VALUE}) should be below the regular price!',
      },
    },
    summary: {
      type: String,
      trim: true,
      required: [true, 'A tour must have a description!!'],
    },
    description: { type: String, trim: true },
    imageCover: {
      type: String,
      required: [true, 'A tour must have a Cover Image!!'],
    },
    images: [String],
    createdAt: { type: Date, default: Date.now, select: false },
    startDates: [Date],
    secretTour: { type: Boolean, default: false },
    startLocation: pointFields,
    locations: [{ ...pointFields, day: Number }],
    guides: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    itinerary: [
      {
        day: Number,
        destination: String,
        car: String,
        overnight: String,
        food: String,
        accommodation: String,
        journey: String,
        leisureTime: String,
        overnightStay: String,
      },
    ],
    tags: { type: [String], default: [] },
    tourType: { type: String, enum: TOUR_TYPES },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

tourSchema.index({ price: 1, ratingsAverage: -1 });
tourSchema.index({ slug: 1 });
tourSchema.index({ startLocation: '2dsphere' });

tourSchema.virtual('durationWeeks').get(function () {
  return this.duration / 7;
});

tourSchema.virtual('reviews', {
  ref: 'Review',
  foreignField: 'tour',
  localField: '_id',
});

// Set once, so renaming a tour does not break links to it.
tourSchema.pre('save', function () {
  // Names without Latin letters have no slug of their own.
  if (!this.slug) this.slug = slugFor(this.name) || this.id;
});

// Hidden tours are invisible to every query, unless it asks for them.
tourSchema.pre(
  /^(find|countDocuments)/,
  function (this: Query<unknown, Tour>) {
    if (this.getOptions().includeHidden) return;
    this.where({ secretTour: { $ne: true } });
  },
);

tourSchema.pre(/^find/, function (this: Query<unknown, Tour>) {
  // Tours are public, so only expose what the tour page shows about a guide.
  this.populate({ path: 'guides', select: 'name photo role' });
});

export const TourModel = model<Tour>('Tour', tourSchema);
