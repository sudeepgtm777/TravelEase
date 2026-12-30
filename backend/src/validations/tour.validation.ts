import { z } from 'zod';
import { DIFFICULTIES, TOUR_TYPES } from '../models/tour.model';
import { numeric, objectId } from './common.validation';

const point = z.object({
  type: z.literal('Point').default('Point'),
  coordinates: z
    .array(z.number())
    .length(2, 'Coordinates must be [longitude, latitude]')
    .refine(
      ([lng, lat]) => Math.abs(lng) <= 180 && Math.abs(lat) <= 90,
      'Coordinates must be a real place on the map',
    ),
  address: z.string().optional(),
  description: z.string().optional(),
});

const text = z.string().optional();

/** What the photo upload returned: a full address, or a file name. */
const photo = z
  .string({ error: 'A tour must have a Cover Image!!' })
  .regex(/^(https:\/\/[^\s"'<>\\]+|[\w.-]+)$/, 'Invalid photo');

const itineraryDay = z.object({
  day: z.number().optional(),
  destination: text,
  car: text,
  overnight: text,
  food: text,
  accommodation: text,
  journey: text,
  leisureTime: text,
  overnightStay: text,
});

export const createTourSchema = z.object({
  name: z.string({ error: 'A tour must have a Name!!' }),
  duration: numeric('Duration'),
  maxGroupSize: numeric('Group size'),
  difficulty: z.enum(DIFFICULTIES, {
    error: 'Difficulty is either easy, medium or difficult',
  }),
  ratingsAverage: numeric('Ratings average').optional(),
  ratingsQuantity: numeric('Ratings quantity').optional(),
  price: numeric('Price'),
  priceDiscount: numeric('Discount price').optional(),
  summary: z.string({ error: 'A tour must have a description!!' }),
  description: text,
  imageCover: photo,
  images: z.array(photo).optional(),
  startDates: z.array(z.coerce.date()).optional(),
  secretTour: z.boolean().optional(),
  // The map searches cannot store a tour without it.
  startLocation: point,
  locations: z.array(point.extend({ day: z.number().optional() })).optional(),
  guides: z.array(objectId('guide')).optional(),
  itinerary: z.array(itineraryDay).optional(),
  tags: z.array(z.string()).optional(),
  tourType: z.enum(TOUR_TYPES).optional(),
});

export const updateTourSchema = createTourSchema.partial();

const unit = z.enum(['mi', 'km'], { error: 'Unit must be mi or km' });

const latlng = z
  .string()
  .transform((value) => value.split(',').map((part) => Number(part || NaN)))
  .refine(
    (parts) =>
      parts.length === 2 &&
      Math.abs(parts[0]) <= 90 &&
      Math.abs(parts[1]) <= 180,
    'Please provide a valid latitude and longitude in format (lat, lng)',
  )
  .transform(([lat, lng]) => ({ lat, lng }));

export const distancesParamsSchema = z.object({ latlng, unit });

export const toursWithinParamsSchema = z.object({
  latlng,
  unit,
  distance: z.coerce
    .number({ error: 'Distance must be a number' })
    .positive('Distance must be above 0'),
});

export const monthlyPlanParamsSchema = z.object({
  year: z.coerce
    .number({ error: 'Year must be a number' })
    .int()
    .min(1970)
    .max(9999),
});
