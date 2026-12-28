import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth.middleware';
import { UserModel } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  adminUpdateUserSchema,
  updateMeSchema,
} from '../validations/user.validation';
import * as factory from './handlerFactory';

export const getMe: RequestHandler = (req, res) => {
  factory.sendDocument(res, currentUser(req));
};

export const updateMe: RequestHandler = async (req, res) => {
  if (req.body?.password || req.body?.passwordConfirm) {
    throw new AppError(
      'This route is not for password update!!. Please use updatePassword',
      400,
    );
  }

  const user = currentUser(req);
  user.set(updateMeSchema.parse(req.body ?? {}));
  if (req.file) user.photo = req.file.filename;
  await user.save({ validateModifiedOnly: true });

  res.status(200).json({ status: 'success', data: { user } });
};

export const deleteMe: RequestHandler = async (req, res) => {
  await UserModel.updateOne({ _id: currentUser(req)._id }, { active: false });
  res.status(204).end();
};

export const createUser: RequestHandler = () => {
  throw new AppError(
    'This route is not yet defined Please use signup Instead!!',
    501,
  );
};

export const getAllUsers = factory.getAll(UserModel, {
  filters: { name: 'string', email: 'string', role: 'string' },
  selectable: ['photo'],
});
export const getUser = factory.getOne(UserModel);
export const updateUser = factory.updateOne(UserModel, adminUpdateUserSchema);
export const deleteUser = factory.deleteOne(UserModel);
