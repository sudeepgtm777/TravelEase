import { z } from 'zod';
import { USER_ROLES } from '../models/user.model';

// Name and email formats are checked by the User model.
const name = z.string({ error: 'A user must have a name!!!' }).trim();
const email = z.string({ error: 'A user must have an Email!' }).trim();
const newPassword = z
  .string({ error: 'Provide a password!' })
  .min(8, 'Password must be at least 8 characters long');

const passwordPair = {
  password: newPassword,
  passwordConfirm: z.string({ error: 'Confirm the password' }),
};

const matching = (data: { password: string; passwordConfirm: string }) =>
  data.password === data.passwordConfirm;
const mismatch = {
  error: 'Passwords are not the same!!',
  path: ['passwordConfirm'],
};

export const signupSchema = z
  .object({ name, email, ...passwordPair })
  .refine(matching, mismatch);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({ email: email.toLowerCase() });

export const resetPasswordSchema = z
  .object(passwordPair)
  .refine(matching, mismatch);

export const updatePasswordSchema = z
  .object({
    passwordCurrent: z.string({ error: 'Provide your current password' }),
    ...passwordPair,
  })
  .refine(matching, mismatch);

export const updateMeSchema = z.object({
  name: name.optional(),
  email: email.optional(),
});

export const adminUpdateUserSchema = z.object({
  name: name.optional(),
  email: email.optional(),
  photo: z.string().optional(),
  role: z.enum(USER_ROLES).optional(),
  active: z.boolean().optional(),
});
