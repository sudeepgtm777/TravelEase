import jwt, { type SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/appError';

const payloadSchema = z.object({ id: z.string(), iat: z.number() });

export const signToken = (userId: string) =>
  jwt.sign({ id: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });

export function verifyToken(token: string) {
  const payload = payloadSchema.safeParse(
    jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }),
  );
  if (!payload.success) {
    throw new AppError('Invalid token! Please try again.', 401);
  }
  return { id: payload.data.id, issuedAt: payload.data.iat };
}
