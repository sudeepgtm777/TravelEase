import type { RequestHandler } from 'express';
import {
  finishPasswordReset,
  finishSignup,
  loginWithPassword,
  startPasswordReset,
  startSignup,
  verifyEmailCode,
} from '../services/emailAuth.service';
import {
  findAdmin,
  findOrCreateGoogleUser,
  getGoogleProfile,
  googleLoginUrl,
} from '../services/google.service';
import { signToken } from '../services/token.service';
import {
  forgotPasswordSchema,
  googleLoginSchema,
  googleUrlSchema,
  passwordLoginSchema,
  setPasswordSchema,
  signupSchema,
  verifyEmailSchema,
} from '../validations/user.validation';

const loginAnswer = (user: { id: string }) => ({
  status: 'success',
  token: signToken(user.id),
  data: { user },
});

export const getGoogleLoginUrl: RequestHandler = (req, res) => {
  const { state, app } = googleUrlSchema.parse(req.query);
  res.status(200).json({ status: 'success', url: googleLoginUrl(state, app) });
};

export const loginWithGoogle: RequestHandler = async (req, res) => {
  const { code, app } = googleLoginSchema.parse(req.body ?? {});
  const profile = await getGoogleProfile(code, app);
  const user =
    app === 'admin'
      ? await findAdmin(profile)
      : await findOrCreateGoogleUser(profile);
  res.status(200).json(loginAnswer(user));
};

export const signup: RequestHandler = async (req, res) => {
  const { name, email, app } = signupSchema.parse(req.body ?? {});
  await startSignup(name, email, app);
  res.status(200).json({
    status: 'success',
    message: 'We sent a code to your email.',
  });
};

export const verifyEmail: RequestHandler = async (req, res) => {
  const { email, code, purpose, app } = verifyEmailSchema.parse(req.body ?? {});
  const setupToken = await verifyEmailCode(email, purpose, code, app);
  res.status(200).json({ status: 'success', setupToken });
};

export const setPassword: RequestHandler = async (req, res) => {
  const { setupToken, password, app } = setPasswordSchema.parse(req.body ?? {});
  const user = await finishSignup(setupToken, password, app);
  res.status(200).json(loginAnswer(user));
};

export const loginWithEmail: RequestHandler = async (req, res) => {
  const { email, password, app } = passwordLoginSchema.parse(req.body ?? {});
  const user = await loginWithPassword(email, password, app);
  res.status(200).json(loginAnswer(user));
};

export const forgotPassword: RequestHandler = async (req, res) => {
  const { email, app } = forgotPasswordSchema.parse(req.body ?? {});
  await startPasswordReset(email, app);
  res.status(200).json({
    status: 'success',
    message: 'If that email has an account, we sent a code.',
  });
};

export const resetPassword: RequestHandler = async (req, res) => {
  const { setupToken, password, app } = setPasswordSchema.parse(req.body ?? {});
  const user = await finishPasswordReset(setupToken, password, app);
  res.status(200).json(loginAnswer(user));
};

/** Tokens are not stored here; the website clears its own cookie. */
export const logout: RequestHandler = (_req, res) => {
  res.status(200).json({ status: 'success' });
};
