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

// No email here: accounts are matched to Google logins by their email, so
// changing it would let someone claim another person's address.
export const updateMeSchema = z.object({ name: name.optional() });

// Names, emails and photos come from Google, so admins only manage access.
export const updateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  active: z.boolean().optional(),
});
