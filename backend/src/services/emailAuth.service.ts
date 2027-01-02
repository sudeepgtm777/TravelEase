import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import {
  EmailCodeModel,
  type EmailCodePurpose,
} from '../models/emailCode.model';
import { UserModel, type UserDocument } from '../models/user.model';
import { AppError } from '../utils/appError';
import type { LoginApp } from '../validations/user.validation';
import * as otpEmail from './otpEmail.service';

const CODE_MINUTES = 10;
const RESEND_SECONDS = 60;
const MAX_ATTEMPTS = 5;
const SETUP_MINUTES = 15;

const hashCode = (email: string, code: string) =>
  crypto
    .createHash('sha256')
    .update(`${email}:${code}:${env.JWT_SECRET}`)
    .digest('hex');

const newCode = () => crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');

const isAdminEmail = (email: string) => env.ADMIN_EMAILS.includes(email);

async function findAccount(email: string) {
  return UserModel.findOne({ email }, '+active +password', {
    includeInactive: true,
  });
}

/** Admins may use email login. Everyone else is refused before a code is sent. */
async function assertAdminAllowed(email: string, app: LoginApp) {
  if (app !== 'admin') return;
  if (isAdminEmail(email)) return;
  const user = await findAccount(email);
  if (user?.role === 'admin' && user.emailVerified) return;
  throw new AppError('This account has no admin access.', 403);
}

async function saveAndSend(
  email: string,
  purpose: EmailCodePurpose,
  name?: string,
) {
  const existing = await EmailCodeModel.findOne({ email, purpose });
  if (
    existing &&
    Date.now() - existing.sentAt.getTime() < RESEND_SECONDS * 1000
  ) {
    throw new AppError('Please wait a minute before asking for another code.', 429);
  }

  const code = newCode();
  await EmailCodeModel.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      name,
      codeHash: hashCode(email, code),
      expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
      attempts: 0,
      sentAt: new Date(),
    },
    { upsert: true },
  );
  await otpEmail.sendOtpEmail(email, code, purpose);
}

export async function startSignup(
  name: string,
  email: string,
  app: LoginApp,
) {
  await assertAdminAllowed(email, app);
  const user = await findAccount(email);
  if (user?.emailVerified || user?.googleId) {
    throw new AppError('This email already has an account. Please log in.', 409);
  }
  if (user?.active === false) {
    throw new AppError('This account has been deactivated.', 403);
  }
  await saveAndSend(email, 'signup', name);
}

export async function startPasswordReset(email: string, app: LoginApp) {
  await assertAdminAllowed(email, app);
  const user = await findAccount(email);
  // Same answer either way, so this cannot be used to find who has an account.
  if (!user || user.active === false) return;
  if (!user.emailVerified && !user.googleId) return;
  await saveAndSend(email, 'reset');
}

async function readCode(
  email: string,
  purpose: EmailCodePurpose,
  code: string,
) {
  const pending = await EmailCodeModel.findOne({ email, purpose });
  if (!pending || pending.expiresAt.getTime() < Date.now()) {
    throw new AppError('That code has expired. Please ask for a new one.', 400);
  }
  if (pending.attempts >= MAX_ATTEMPTS) {
    throw new AppError('Too many wrong codes. Please ask for a new one.', 400);
  }

  const given = Buffer.from(hashCode(email, code));
  const saved = Buffer.from(pending.codeHash);
  const matches =
    given.length === saved.length && crypto.timingSafeEqual(given, saved);
  if (!matches) {
    pending.attempts += 1;
    await pending.save();
    throw new AppError('That code is not correct.', 400);
  }
  return pending;
}

const setupToken = (
  email: string,
  purpose: EmailCodePurpose,
  app: LoginApp,
  name?: string,
) =>
  jwt.sign({ email, purpose, app, name, kind: 'email-setup' }, env.JWT_SECRET, {
    expiresIn: `${SETUP_MINUTES}m`,
  });

export async function verifyEmailCode(
  email: string,
  purpose: EmailCodePurpose,
  code: string,
  app: LoginApp,
) {
  await assertAdminAllowed(email, app);
  const pending = await readCode(email, purpose, code);
  await pending.deleteOne();
  return setupToken(email, purpose, app, pending.name);
}

function readSetupToken(token: string, purpose: EmailCodePurpose, app: LoginApp) {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as {
      email?: string;
      purpose?: string;
      app?: string;
      name?: string;
      kind?: string;
    };
    if (
      payload.kind !== 'email-setup' ||
      payload.purpose !== purpose ||
      payload.app !== app ||
      typeof payload.email !== 'string'
    ) {
      throw new Error('mismatch');
    }
    return { email: payload.email, name: payload.name };
  } catch {
    throw new AppError('That step has expired. Please start again.', 401);
  }
}

export async function finishSignup(
  token: string,
  password: string,
  app: LoginApp,
): Promise<UserDocument> {
  const { email, name } = readSetupToken(token, 'signup', app);
  await assertAdminAllowed(email, app);

  const existing = await findAccount(email);
  if (existing?.emailVerified || existing?.googleId) {
    throw new AppError('This email already has an account. Please log in.', 409);
  }

  const role = app === 'admin' || isAdminEmail(email) ? 'admin' : 'user';
  if (existing) {
    if (name) existing.name = name;
    existing.password = password;
    existing.emailVerified = true;
    if (role === 'admin') existing.role = 'admin';
    await existing.save({ validateModifiedOnly: true });
    return existing;
  }

  return UserModel.create({
    name: (name?.trim() || email.split('@')[0]).slice(0, 100),
    email,
    password,
    emailVerified: true,
    role,
  });
}

export async function finishPasswordReset(
  token: string,
  password: string,
  app: LoginApp,
): Promise<UserDocument> {
  const { email } = readSetupToken(token, 'reset', app);
  await assertAdminAllowed(email, app);
  const user = await findAccount(email);
  if (!user || user.active === false) {
    throw new AppError('That step has expired. Please start again.', 401);
  }
  user.password = password;
  user.emailVerified = true;
  await user.save({ validateModifiedOnly: true });
  return user;
}

export async function loginWithPassword(
  email: string,
  password: string,
  app: LoginApp,
): Promise<UserDocument> {
  const user = await findAccount(email);
  const wrong = new AppError('Incorrect email or password.', 401);
  if (!user || !(await user.passwordMatches(password))) throw wrong;
  if (user.active === false) {
    throw new AppError('This account has been deactivated.', 403);
  }
  if (!user.emailVerified) {
    throw new AppError('Please verify your email before logging in.', 403);
  }
  if (app === 'admin' && user.role !== 'admin' && !isAdminEmail(email)) {
    throw new AppError('This account has no admin access.', 403);
  }
  if (app === 'admin' && isAdminEmail(email) && user.role !== 'admin') {
    user.role = 'admin';
    await user.save({ validateModifiedOnly: true });
  }
  return user;
}
