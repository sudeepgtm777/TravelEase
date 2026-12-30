import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth.middleware';
import { BookingModel } from '../models/booking.model';
import { ReviewModel } from '../models/review.model';
import { TourModel } from '../models/tour.model';
import { UserModel, type UserDocument } from '../models/user.model';
import * as overview from '../services/adminOverview.service';
import { saveTourPhoto } from '../services/photoStorage.service';
import { AppError } from '../utils/appError';
import { listDocuments } from '../utils/listQuery';
import {
  createTourSchema,
  updateTourSchema,
} from '../validations/tour.validation';
import { updateUserSchema } from '../validations/user.validation';
import * as factory from './handlerFactory';

type ById = RequestHandler<{ id: string }>;

export const getOverview: RequestHandler = async (_req, res) => {
  factory.sendDocument(res, await overview.getOverview());
};

export const uploadTourPhoto: RequestHandler = async (req, res) => {
  if (!req.file) throw new AppError('Please choose a photo.', 400);
  const photo = await saveTourPhoto(req.file.buffer);
  factory.sendDocument(res, { photo }, 201);
};

// Tours, including the hidden ones

const withHidden = { includeHidden: true };

export const getTours = factory.getAll(TourModel, {
  filters: {
    name: 'string',
    price: 'number',
    duration: 'number',
    difficulty: 'string',
    ratingsAverage: 'number',
    secretTour: 'boolean',
  },
  search: ['name'],
  query: withHidden,
});
export const getTour = factory.getOne(TourModel, { query: withHidden });
export const createTour = factory.createOne(TourModel, createTourSchema);
export const updateTour = factory.updateOne(
  TourModel,
  updateTourSchema,
  withHidden,
);

export const deleteTour: ById = async (req, res) => {
  const { id } = req.params;
  if (await BookingModel.exists({ tour: id })) {
    throw new AppError(
      'This tour has bookings, so it cannot be deleted. Hide it instead.',
      409,
    );
  }
  const tour = await TourModel.findByIdAndDelete(id, withHidden);
  if (!tour) throw factory.notFound();
  await ReviewModel.deleteMany({ tour: id });
  res.status(200).json({ status: 'success', data: null });
};

// Users, including the deactivated ones

const withInactive = { includeInactive: true };

/** `active` is private everywhere else, so it is added back here. */
const forAdmin = (user: UserDocument) => ({
  ...user.toJSON(),
  active: user.active !== false,
});

export const getUsers: RequestHandler = async (req, res) => {
  const { active, ...query } = req.query;
  // Accounts from before this field existed count as active.
  const status =
    active === 'true'
      ? { active: { $ne: false } }
      : active === 'false'
        ? { active: false }
        : {};

  const { docs, total } = await listDocuments(
    UserModel,
    query,
    {
      filters: { name: 'string', email: 'string', role: 'string' },
      search: ['name', 'email'],
      alwaysSelect: '+active',
      query: withInactive,
    },
    status,
  );
  factory.sendList(res, (docs as UserDocument[]).map(forAdmin), total);
};

export const updateUser: ById = async (req, res) => {
  const changes = updateUserSchema.parse(req.body ?? {});
  const user = await UserModel.findById(
    req.params.id,
    '+active',
    withInactive,
  );
  if (!user) throw factory.notFound();

  // Also guarantees that there is always at least one admin left.
  const losesAccess =
    changes.active === false ||
    (changes.role !== undefined && changes.role !== 'admin');
  if (user.id === currentUser(req).id && losesAccess) {
    throw new AppError(
      'You cannot remove your own admin access. Ask another admin.',
      400,
    );
  }

  user.set(changes);
  await user.save({ validateModifiedOnly: true });
  factory.sendDocument(res, forAdmin(user));
};
