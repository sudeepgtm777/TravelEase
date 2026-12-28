import type { ErrorRequestHandler, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { isProduction } from '../config/env';
import { AppError } from '../utils/appError';
import logger from '../utils/logger';

const invalidInput = (messages: string[]) =>
  new AppError(`Invalid input data. ${messages.join('. ')}`, 400);

/** Turns known library errors into an AppError; returns null for anything else. */
function toAppError(err: unknown): AppError | null {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) {
    return invalidInput(err.issues.map((issue) => issue.message));
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return invalidInput(Object.values(err.errors).map((e) => e.message));
  }
  if (err instanceof mongoose.Error.CastError) {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  }
  if (err instanceof jwt.TokenExpiredError) {
    return new AppError('Your token has expired. Please login again.', 401);
  }
  if (err instanceof jwt.JsonWebTokenError) {
    return new AppError('Invalid token! Please try again.', 401);
  }
  if (err instanceof multer.MulterError) {
    return new AppError(
      err.code === 'LIMIT_FILE_SIZE' ? 'That image is too large.' : err.message,
      400,
    );
  }

  if (err instanceof Error) {
    const { code, keyValue, status, expose } = err as Error & {
      code?: number;
      keyValue?: Record<string, unknown>;
      status?: number;
      expose?: boolean;
    };
    if (code === 11000) {
      const value = Object.values(keyValue ?? {})[0];
      return new AppError(
        `Duplicate field value: "${value}". Please use another value!`,
        400,
      );
    }
    // Body parser errors (malformed JSON, body too large).
    if (expose && status && status >= 400 && status < 500) {
      return new AppError(err.message, status);
    }
  }

  return null;
}

export const notFoundHandler: RequestHandler = (req) => {
  throw new AppError(`Can't find ${req.originalUrl} on this server`, 404);
};

export const globalErrorHandler: ErrorRequestHandler = (
  err,
  _req,
  res,
  next,
) => {
  if (res.headersSent) return next(err);

  const known = toAppError(err);
  if (known) {
    res
      .status(known.statusCode)
      .json({ status: known.status, message: known.message });
    return;
  }

  logger.error(err);
  res.status(500).json({
    status: 'error',
    message: 'Something went very wrong!',
    ...(isProduction ? {} : { error: String(err), stack: err?.stack }),
  });
};
