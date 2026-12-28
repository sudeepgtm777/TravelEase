import { z } from 'zod';
import { USER_ROLES } from '../models/user.model';

// Name and email formats are checked by the User model.
const name = z.string({ error: 'A user must have a name!!!' }).trim();
const email = z.string({ error: 'A user must have an Email!' }).trim();

/** Random text the website uses to recognise its own login attempts. */
export const googleUrlSchema = z.object({
  state: z.string({ error: 'Missing state' }).min(20).max(200),
});

export const googleLoginSchema = z.object({
  code: z.string({ error: 'Missing code from Google' }).min(1).max(2000),
});

// No email here: accounts are matched to Google logins by their email, so
// changing it would let someone claim another person's address.
export const updateMeSchema = z.object({ name: name.optional() });

export const adminUpdateUserSchema = z.object({
  name: name.optional(),
  email: email.optional(),
  photo: z.string().optional(),
  role: z.enum(USER_ROLES).optional(),
  active: z.boolean().optional(),
});
