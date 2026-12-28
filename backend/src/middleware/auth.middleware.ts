import type { Request, RequestHandler } from 'express';
import {
  UserModel,
  type UserDocument,
  type UserRole,
} from '../models/user.model';
import { verifyToken } from '../services/token.service';
import { AppError } from '../utils/appError';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserDocument;
    }
  }
}

/** Requires a valid `Authorization: Bearer <token>` header. */
export const protect: RequestHandler = async (req, _res, next) => {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) {
    throw new AppError(
      'You are not logged in! Please log in to get access.',
      401,
    );
  }

  const { id, issuedAt } = verifyToken(token);

  const user = await UserModel.findById(id);
  if (!user) {
    throw new AppError(
      'The user belonging to this token does no longer exist.',
      401,
    );
  }
  if (user.changedPasswordAfter(issuedAt)) {
    throw new AppError(
      'User recently changed password! Please log in again.',
      401,
    );
  }

  req.user = user;
  next();
};

/** The logged-in user, for handlers that run after `protect`. */
export function currentUser(req: Request): UserDocument {
  if (!req.user) {
    throw new AppError(
      'You are not logged in! Please log in to get access.',
      401,
    );
  }
  return req.user;
}

export const restrictTo =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(currentUser(req).role)) {
      throw new AppError(
        'You do not have permission to perform this action',
        403,
      );
    }
    next();
  };
