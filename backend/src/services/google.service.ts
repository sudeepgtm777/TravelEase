import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import {
  LEGACY_PASSWORD_FIELDS,
  UserModel,
  type UserDocument,
} from '../models/user.model';
import { AppError } from '../utils/appError';
import logger from '../utils/logger';

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
}

let client: OAuth2Client | undefined;

export function getGoogleClient(): OAuth2Client {
  if (!client) {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      throw new AppError('Google login is not set up on this server.', 503);
    }
    client = new OAuth2Client({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      // Must be listed under "Authorized redirect URIs" in Google Cloud.
      redirectUri: `${env.FRONTEND_URL}/auth/google/callback`,
    });
  }
  return client;
}

/** Where to send a visitor to choose their Google account. */
export const googleLoginUrl = (state: string): string =>
  getGoogleClient().generateAuthUrl({
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
    state,
  });

/** Swaps the one-time code from Google for the visitor's verified identity. */
export async function getGoogleProfile(code: string): Promise<GoogleProfile> {
  const google = getGoogleClient();

  let payload;
  try {
    const { tokens } = await google.getToken(code);
    const ticket = await google.verifyIdToken({
      idToken: tokens.id_token ?? '',
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (error) {
    // Only the message: the full error can contain the client secret.
    logger.error(
      `Google login failed: ${error instanceof Error ? error.message : error}`,
    );
    throw new AppError('Google login failed. Please try again.', 401);
  }

  if (!payload?.email || !payload.email_verified) {
    throw new AppError('Google has not verified this email address.', 401);
  }

  const email = payload.email.toLowerCase();
  return {
    googleId: payload.sub,
    email,
    name: (payload.name?.trim() || email.split('@')[0]).slice(0, 100),
  };
}

const isAdminEmail = (email: string) => env.ADMIN_EMAILS.includes(email);

/** Finds the account for a Google login, linking or creating it if needed. */
export async function findOrCreateGoogleUser(
  profile: GoogleProfile,
): Promise<UserDocument> {
  const { googleId, email, name } = profile;
  const find = (filter: { googleId: string } | { email: string }) =>
    UserModel.findOne(filter, '+active', { includeInactive: true });

  const user = (await find({ googleId })) ?? (await find({ email }));

  if (!user) {
    return UserModel.create({
      googleId,
      email,
      name,
      role: isAdminEmail(email) ? 'admin' : 'user',
    });
  }
  if (user.active === false) {
    throw new AppError('This account has been deactivated.', 403);
  }
  if (!user.googleId) return linkToGoogle(user, profile);
  if (user.googleId !== googleId) {
    throw new AppError(
      'This email address belongs to another Google account.',
      409,
    );
  }

  if (isAdminEmail(email) && user.role !== 'admin') {
    user.role = 'admin';
    await user.save({ validateModifiedOnly: true });
  }
  return user;
}

/**
 * Hands an account from the old password system to the Google user who owns its
 * email address. Nobody had to prove they owned that address before, so:
 * - admin rights are only kept by the addresses in ADMIN_EMAILS;
 * - every earlier session ends, and the old password is deleted.
 */
async function linkToGoogle(
  user: UserDocument,
  { googleId, email }: GoogleProfile,
): Promise<UserDocument> {
  user.googleId = googleId;
  if (isAdminEmail(email)) user.role = 'admin';
  else if (user.role === 'admin') user.role = 'user';
  // One second back, so the token issued right after this stays valid.
  user.passwordChangedAt = new Date(Date.now() - 1000);
  for (const field of LEGACY_PASSWORD_FIELDS) {
    user.set(field, undefined, { strict: false });
  }
  await user.save({ validateModifiedOnly: true });
  return user;
}
