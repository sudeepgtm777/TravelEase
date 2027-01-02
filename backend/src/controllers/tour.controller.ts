import type { RequestHandler } from 'express';
import { tourReviewPopulate } from '../models/review.model';
import { TourModel } from '../models/tour.model';
import { AppError } from '../utils/appError';
import { listDocuments, type ListOptions } from '../utils/listQuery';
import {
  distancesParamsSchema,
  monthlyPlanParamsSchema,
  toursWithinParamsSchema,
} from '../validations/tour.validation';
import * as factory from './handlerFactory';

const listOptions: ListOptions = {
  filters: {
    name: 'string',
    slug: 'string',
    duration: 'number',
    maxGroupSize: 'number',
    difficulty: 'string',
    ratingsAverage: 'number',
    ratingsQuantity: 'number',
    price: 'number',
    priceDiscount: 'number',
    tags: 'string',
    tourType: 'string',
    startDates: 'date',
  },
  selectable: [
    'summary',
    'description',
    'imageCover',
    'images',
    'startLocation',
    'locations',
    'guides',
    'itinerary',
  ],
};

export const getAllTours = factory.getAll(TourModel, listOptions);

export const getTopTours: RequestHandler = async (req, res) => {
  const { docs } = await listDocuments(
    TourModel,
    {
      ...req.query,
      limit: '5',
      sort: '-ratingsAverage,price',
      fields: 'name,price,ratingsAverage,summary,difficulty',
    },
    listOptions,
  );
  factory.sendList(res, docs);
};

export const getTour: RequestHandler<{ id: string }> = async (req, res) => {
  const tour = await TourModel.findById(req.params.id).populate(
    tourReviewPopulate(req.user?.id),
  );
  if (!tour) throw new AppError('No document found with Id!!', 404);
  factory.sendDocument(res, tour);
};

export const getTourBySlug: RequestHandler<{ slug: string }> = async (
  req,
  res,
) => {
  const tour = await TourModel.findOne({ slug: req.params.slug }).populate(
    tourReviewPopulate(req.user?.id),
  );
  if (!tour) throw new AppError('There is no tour with that name!!', 404);
  factory.sendDocument(res, tour);
};

export const getTourStats: RequestHandler = async (_req, res) => {
  const stats = await TourModel.aggregate([
    { $match: { ratingsAverage: { $gte: 4.5 } } },
    {
      $group: {
        _id: { $toUpper: '$difficulty' },
        numTours: { $sum: 1 },
        numRatings: { $sum: '$ratingsQuantity' },
        avgRating: { $avg: '$ratingsAverage' },
        avgPrice: { $avg: '$price' },
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
      },
    },
    { $sort: { avgPrice: 1 } },
  ]);
  res.status(200).json({ status: 'success', data: { stats } });
};

export const getMonthlyPlan: RequestHandler = async (req, res) => {
  const { year } = monthlyPlanParamsSchema.parse(req.params);

  const plan = await TourModel.aggregate([
    { $unwind: '$startDates' },
    {
      $match: {
        startDates: {
          $gte: new Date(Date.UTC(year, 0, 1)),
          $lt: new Date(Date.UTC(year + 1, 0, 1)),
        },
      },
    },
    {
      $group: {
        _id: { $month: '$startDates' },
        numTourStarts: { $sum: 1 },
        tours: { $push: '$name' },
      },
    },
    { $addFields: { month: '$_id' } },
    { $project: { _id: 0 } },
    { $sort: { numTourStarts: -1 } },
  ]);
  res.status(200).json({ status: 'success', data: { plan } });
};

export const getToursWithin: RequestHandler = async (req, res) => {
  const { distance, latlng, unit } = toursWithinParamsSchema.parse(req.params);
  const earthRadius = unit === 'mi' ? 3963.2 : 6378.1;

  const tours = await TourModel.find({
    startLocation: {
      $geoWithin: {
        $centerSphere: [[latlng.lng, latlng.lat], distance / earthRadius],
      },
    },
  });
  factory.sendList(res, tours);
};

export const getDistances: RequestHandler = async (req, res) => {
  const { latlng, unit } = distancesParamsSchema.parse(req.params);

  const distances = await TourModel.aggregate([
    {
      // $geoNear always needs to be the first stage.
      $geoNear: {
        near: { type: 'Point', coordinates: [latlng.lng, latlng.lat] },
        distanceField: 'distance',
        distanceMultiplier: unit === 'mi' ? 0.000621371 : 0.001,
      },
    },
    { $project: { distance: 1, name: 1 } },
  ]);
  factory.sendDocument(res, distances);
};
