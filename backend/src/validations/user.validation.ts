import { z } from 'zod';
import { USER_ROLES } from '../models/user.model';

// The rest of the name rules are in the User model.
const name = z.string({ error: 'A user must have a name!!!' }).trim();

/** Which website a login belongs to. */
export const LOGIN_APPS = ['website', 'admin'] as const;
export type LoginApp = (typeof LOGIN_APPS)[number];
const app = z.enum(LOGIN_APPS).default('website');

export const googleUrlSchema = z.object({
  // Random text the website uses to recognise its own login attempts.
  state: z.string({ error: 'Missing state' }).min(20).max(200),
  app,
});

export const googleLoginSchema = z.object({
  code: z.string({ error: 'Missing code from Google' }).min(1).max(2000),
  app,
});

const email = z
  .string({ error: 'Please enter your email address' })
  .trim()
  .toLowerCase()
  .email('Use a valid email address');

const password = z
  .string({ error: 'Please enter a password' })
  .min(8, 'A password must have at least 8 characters')
  .max(72, 'A password can have at most 72 characters');

const otp = z
  .string({ error: 'Please enter the code from your email' })
  .trim()
  .regex(/^\d{6}$/, 'The code is 6 digits');

export const signupSchema = z.object({
  name: name.min(1, 'Please enter your name').max(100),
  email,
  app,
});

export const verifyEmailSchema = z.object({
  email,
  code: otp,
  purpose: z.enum(['signup', 'reset']),
  app,
});

export const setPasswordSchema = z.object({
  setupToken: z.string({ error: 'Please start again' }).min(1),
  password,
  app,
});

export const passwordLoginSchema = z.object({ email, password, app });

export const forgotPasswordSchema = z.object({ email, app });

// No email here: accounts are matched to Google logins by their email, so
// changing it would let someone claim another person's address.
export const updateMeSchema = z.object({ name: name.optional() });

// Names, emails and photos come from Google, so admins only manage access.
export const updateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  active: z.boolean().optional(),
});
