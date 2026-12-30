import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth.middleware';
import { UserModel } from '../models/user.model';
import { updateMeSchema } from '../validations/user.validation';
import * as factory from './handlerFactory';

export const getMe: RequestHandler = (req, res) => {
  factory.sendDocument(res, currentUser(req));
};

export const updateMe: RequestHandler = async (req, res) => {
  const user = currentUser(req);
  user.set(updateMeSchema.parse(req.body ?? {}));
  await user.save({ validateModifiedOnly: true });

  res.status(200).json({ status: 'success', data: { user } });
};

export const deleteMe: RequestHandler = async (req, res) => {
  await UserModel.updateOne({ _id: currentUser(req)._id }, { active: false });
  res.status(204).end();
};
