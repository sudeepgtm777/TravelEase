import type { RequestHandler } from 'express';
import {
  findAdmin,
  findOrCreateGoogleUser,
  getGoogleProfile,
  googleLoginUrl,
} from '../services/google.service';
import { signToken } from '../services/token.service';
import {
  googleLoginSchema,
  googleUrlSchema,
} from '../validations/user.validation';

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
  res.status(200).json({
    status: 'success',
    token: signToken(user.id),
    data: { user },
  });
};

/** Tokens are not stored here; the website clears its own cookie. */
export const logout: RequestHandler = (_req, res) => {
  res.status(200).json({ status: 'success' });
};
