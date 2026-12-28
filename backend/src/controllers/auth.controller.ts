import type { RequestHandler, Response } from 'express';
import { currentUser } from '../middleware/auth.middleware';
import {
  UserModel,
  hashResetToken,
  type UserDocument,
} from '../models/user.model';
import { sendPasswordResetEmail } from '../services/email.service';
import { signToken } from '../services/token.service';
import { AppError } from '../utils/appError';
import logger from '../utils/logger';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  updatePasswordSchema,
} from '../validations/user.validation';

const sendToken = (res: Response, user: UserDocument, statusCode = 200) =>
  res.status(statusCode).json({
    status: 'success',
    token: signToken(user.id),
    data: { user },
  });

export const signup: RequestHandler = async (req, res) => {
  const { name, email, password } = signupSchema.parse(req.body ?? {});
  const user = await UserModel.create({ name, email, password });
  sendToken(res, user, 201);
};

export const login: RequestHandler = async (req, res) => {
  const credentials = loginSchema.safeParse(req.body ?? {});
  if (!credentials.success) {
    throw new AppError('Please provide email and password!', 400);
  }

  const { email, password } = credentials.data;
  const user = await UserModel.findOne({ email }).select('+password');
  if (!user || !(await user.correctPassword(password))) {
    throw new AppError('Incorrect email or password', 401);
  }
  sendToken(res, user);
};

/** Tokens are not stored here; the website clears its own cookie. */
export const logout: RequestHandler = (_req, res) => {
  res.status(200).json({ status: 'success' });
};

export const forgotPassword: RequestHandler = async (req, res) => {
  const { email } = forgotPasswordSchema.parse(req.body ?? {});

  const user = await UserModel.findOne({ email });
  if (!user) throw new AppError('There is no user with email address.', 404);

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  try {
    await sendPasswordResetEmail(user, resetToken);
  } catch (error) {
    logger.error(error);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    throw new AppError(
      'There was an error sending the email. Try again later!',
      500,
    );
  }

  res.status(200).json({ status: 'success', message: 'Token sent to email!' });
};

export const resetPassword: RequestHandler<{ token: string }> = async (
  req,
  res,
) => {
  const { password } = resetPasswordSchema.parse(req.body ?? {});

  const user = await UserModel.findOne({
    passwordResetToken: hashResetToken(req.params.token),
    passwordResetExpires: { $gt: new Date() },
  });
  if (!user) throw new AppError('Token is invalid or has expired', 400);

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save({ validateModifiedOnly: true });
  sendToken(res, user);
};

export const updatePassword: RequestHandler = async (req, res) => {
  const { passwordCurrent, password } = updatePasswordSchema.parse(
    req.body ?? {},
  );

  const user = await UserModel.findById(currentUser(req).id).select(
    '+password',
  );
  if (!user || !(await user.correctPassword(passwordCurrent))) {
    throw new AppError('Your current password is wrong.', 401);
  }

  user.password = password;
  await user.save({ validateModifiedOnly: true });
  sendToken(res, user);
};
