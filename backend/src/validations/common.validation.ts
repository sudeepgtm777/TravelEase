import { isValidObjectId } from 'mongoose';
import { z } from 'zod';

export const objectId = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .refine((value) => isValidObjectId(value), `Invalid ${label}`);

/** A number, or a numeric string as sent by multipart forms. */
export const numeric = (label: string) =>
  z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() ? Number(value) : value,
    z.number({ error: `${label} must be a number` }),
  );
