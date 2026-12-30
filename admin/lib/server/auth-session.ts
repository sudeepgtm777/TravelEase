import type { NextResponse } from 'next/server';

/** Not "token": on localhost the website shares its cookies with this app. */
export const AUTH_TOKEN_COOKIE = 'admin_token';

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
} as const;

/** Reads the expiry from a token the backend has just issued. */
function tokenExpiry(token: string): Date | undefined {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64url').toString('utf8'),
    );
    return typeof payload.exp === 'number'
      ? new Date(payload.exp * 1000)
      : undefined;
  } catch {
    return undefined;
  }
}

/** The cookie lasts exactly as long as the token inside it. */
export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_TOKEN_COOKIE, token, {
    ...cookieOptions,
    expires: tokenExpiry(token),
  });
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set(AUTH_TOKEN_COOKIE, '', { ...cookieOptions, maxAge: 0 });
}
