import crypto from 'node:crypto';
import { isIP } from 'node:net';
import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env';

const CLIENT_IP_HEADER = 'x-travelease-client-ip';
const PROXY_SECRET_HEADER = 'x-travelease-proxy-secret';

const digest = (value: string) =>
  crypto.createHash('sha256').update(value).digest();

/**
 * The address a request is counted against.
 *
 * Website traffic arrives from the Next.js server, so without help every visitor
 * would share one allowance. That server sends the visitor's address in its own
 * header, which is only believed when it also sends the shared secret.
 */
export function clientAddress(req: Request): string {
  const secret = req.get(PROXY_SECRET_HEADER);
  const forwarded = req.get(CLIENT_IP_HEADER)?.trim();

  if (
    env.PROXY_SHARED_SECRET &&
    secret &&
    forwarded &&
    isIP(forwarded) &&
    crypto.timingSafeEqual(digest(secret), digest(env.PROXY_SHARED_SECRET))
  ) {
    return forwarded;
  }
  return req.ip ?? '0.0.0.0';
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const buildLimiter = (
  limit: number,
  message: string,
  options: { skipSuccessfulRequests?: boolean } = {},
) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(clientAddress(req)),
    message: { status: 'failed', message },
    ...options,
  });

export const apiLimiter = buildLimiter(
  env.RATE_LIMIT_API_MAX,
  'Too many requests from this IP, Please try again later...',
);

export const loginLimiter = buildLimiter(
  env.RATE_LIMIT_LOGIN_MAX,
  'Too many login attempts, please try again later.',
  { skipSuccessfulRequests: true },
);

export const signupLimiter = buildLimiter(
  env.RATE_LIMIT_SIGNUP_MAX,
  'Too many sign-up attempts, please try again later.',
);

export const passwordResetLimiter = buildLimiter(
  env.RATE_LIMIT_PASSWORD_RESET_MAX,
  'Too many password reset requests, please try again later.',
);

/**
 * Separate from loginLimiter on purpose: people reset their password right after
 * failing to log in, and must not already be out of attempts by then.
 */
export const passwordChangeLimiter = buildLimiter(
  env.RATE_LIMIT_LOGIN_MAX,
  'Too many attempts, please try again later.',
  { skipSuccessfulRequests: true },
);
