import { NextResponse, type NextRequest } from 'next/server';
import { loginUrl } from './lib/return-url';
import { AUTH_TOKEN_COOKIE } from './lib/server/auth-session';

/**
 * Sends guests to the login page early. The pages themselves still check that
 * the login is valid and belongs to an admin.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(AUTH_TOKEN_COOKIE)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(
    new URL(loginUrl(pathname + search), request.url),
  );
}

export const config = {
  matcher: ['/', '/tours/:path*', '/bookings', '/users', '/reviews'],
};
