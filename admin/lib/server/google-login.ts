import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import type { LoginError } from '../login-errors';
import { safeReturnUrl } from '../return-url';
import { cookieOptions } from './auth-session';

/**
 * Remembers a login attempt while the visitor is at Google. The callback only
 * continues when Google returns the same random `state`, which proves that this
 * browser started the login.
 */
const ATTEMPT_COOKIE = 'admin_google_login';
const attemptCookieOptions = { ...cookieOptions, path: '/auth/google' };

export interface LoginAttempt {
  state: string;
  returnUrl: string;
}

export function saveAttempt(
  response: NextResponse,
  attempt: LoginAttempt,
): void {
  response.cookies.set(ATTEMPT_COOKIE, JSON.stringify(attempt), {
    ...attemptCookieOptions,
    maxAge: 10 * 60,
  });
}

export function readAttempt(request: NextRequest): LoginAttempt | null {
  try {
    const saved = JSON.parse(request.cookies.get(ATTEMPT_COOKIE)?.value ?? '');
    if (typeof saved?.state !== 'string') return null;
    return { state: saved.state, returnUrl: safeReturnUrl(saved.returnUrl) };
  } catch {
    return null;
  }
}

export const clearAttempt = (response: NextResponse) =>
  response.cookies.set(ATTEMPT_COOKIE, '', {
    ...attemptCookieOptions,
    maxAge: 0,
  });

export function sameState(expected: string, received: string | null): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(received ?? '');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Relative addresses keep visitors on the domain they are already using. */
export const redirectTo = (location: string) =>
  new NextResponse(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store' },
  });

export const redirectToLogin = (error: LoginError, returnUrl: string) =>
  redirectTo(`/login?${new URLSearchParams({ error, returnUrl })}`);

export function loginErrorFor(status: number): LoginError {
  if (status === 403) return 'no_access';
  if (status === 429) return 'busy';
  return status >= 500 ? 'unavailable' : 'failed';
}
