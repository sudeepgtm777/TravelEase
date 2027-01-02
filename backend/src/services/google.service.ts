import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import {
  LEGACY_PASSWORD_FIELDS,
  UserModel,
  type UserDocument,
} from '../models/user.model';
import { AppError } from '../utils/appError';
import logger from '../utils/logger';
import type { LoginApp } from '../validations/user.validation';

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  picture?: string;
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
    });
  }
  return client;
}

/** Must be listed under "Authorized redirect URIs" in Google Cloud. */
function returnAddress(app: LoginApp): string {
  const site = app === 'admin' ? env.ADMIN_URL : env.FRONTEND_URL;
  if (!site) {
    throw new AppError('The admin panel is not set up on this server.', 503);
  }
  return `${site}/auth/google/callback`;
}

/** Where to send a visitor to choose their Google account. */
export const googleLoginUrl = (state: string, app: LoginApp): string =>
  getGoogleClient().generateAuthUrl({
    redirect_uri: returnAddress(app),
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
    state,
  });

/** Swaps the one-time code from Google for the visitor's verified identity. */
export async function getGoogleProfile(
  code: string,
  app: LoginApp,
): Promise<GoogleProfile> {
  const google = getGoogleClient();
  const redirectUri = returnAddress(app);

  let payload;
  try {
    const { tokens } = await google.getToken({
      code,
      redirect_uri: redirectUri,
    });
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
    picture: pictureUrl(payload.picture),
  };
}

/** Google's address ends in a size of 96 pixels, too small for the account page. */
const pictureUrl = (picture: string | undefined) =>
  picture?.startsWith('https://')
    ? picture.replace(/=s\d+-c$/, '=s256-c')
    : undefined;

const isAdminEmail = (email: string) => env.ADMIN_EMAILS.includes(email);

/** The account for a Google login, or null when this is a new visitor. */
async function findUser({ googleId, email }: GoogleProfile) {
  const find = (filter: { googleId: string } | { email: string }) =>
    UserModel.findOne(filter, '+active', { includeInactive: true });
  return (await find({ googleId })) ?? (await find({ email }));
}

/**
 * Logs in to the admin panel. Everyone else is refused before anything is
 * saved, so visiting the panel never creates or changes an account.
 */
export async function findAdmin(profile: GoogleProfile): Promise<UserDocument> {
  if (!isAdminEmail(profile.email)) {
    const user = await findUser(profile);
    // The role of an account that is not linked yet proves nothing.
    if (user?.role !== 'admin' || user.googleId !== profile.googleId) {
      throw new AppError('This Google account has no admin access.', 403);
    }
  }
  return findOrCreateGoogleUser(profile);
}

/** Finds the account for a Google login, linking or creating it if needed. */
export async function findOrCreateGoogleUser(
  profile: GoogleProfile,
): Promise<UserDocument> {
  const { googleId, email, name, picture } = profile;
  const user = await findUser(profile);

  if (!user) {
    return UserModel.create({
      googleId,
      email,
      name,
      photo: picture,
      emailVerified: true,
      role: isAdminEmail(email) ? 'admin' : 'user',
    });
  }
  if (user.active === false) {
    throw new AppError('This account has been deactivated.', 403);
  }
  if (!user.googleId) {
    return user.emailVerified
      ? linkVerifiedAccount(user, profile)
      : linkToGoogle(user, profile);
  }
  if (user.googleId !== googleId) {
    throw new AppError(
      'This email address belongs to another Google account.',
      409,
    );
  }

  if (isAdminEmail(email)) user.role = 'admin';
  if (picture) user.photo = picture;
  user.emailVerified = true;
  await user.save({ validateModifiedOnly: true });
  return user;
}

/** A password account already proved this email, so Google is only added to it. */
async function linkVerifiedAccount(
  user: UserDocument,
  { googleId, email, picture }: GoogleProfile,
): Promise<UserDocument> {
  user.googleId = googleId;
  user.emailVerified = true;
  if (picture) user.photo = picture;
  if (isAdminEmail(email)) user.role = 'admin';
  await user.save({ validateModifiedOnly: true });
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
  { googleId, email, picture }: GoogleProfile,
): Promise<UserDocument> {
  user.googleId = googleId;
  user.emailVerified = true;
  if (picture) user.photo = picture;
  if (isAdminEmail(email)) user.role = 'admin';
  else if (user.role === 'admin') user.role = 'user';
  // One second back, so the token issued right after this stays valid.
  user.passwordChangedAt = new Date(Date.now() - 1000);
  user.set('password', undefined);
  for (const field of LEGACY_PASSWORD_FIELDS) {
    user.set(field, undefined, { strict: false });
  }
  await user.save({ validateModifiedOnly: true });
  return user;
}
