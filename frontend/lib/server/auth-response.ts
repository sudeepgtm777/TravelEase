import 'server-only';
import { NextResponse } from 'next/server';
import { setAuthCookie } from './auth-session';
import { backendFetch } from './backend';

/**
 * Sends a login-type request to the backend and stores the returned token in an
 * httpOnly cookie. The token itself is never sent to the browser.
 */
export async function authenticate(
  request: Request,
  method: 'POST' | 'PATCH',
  path: string,
): Promise<NextResponse> {
  let upstream: Response;
  try {
    upstream = await backendFetch(path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: await request.text(),
    });
  } catch (error) {
    console.error('Could not reach the API:', error);
    return backendUnavailable();
  }

  const body = await upstream.json().catch(() => null);
  if (!upstream.ok || typeof body?.token !== 'string') {
    return NextResponse.json(
      {
        status: body?.status ?? 'error',
        message: body?.message ?? 'Something went wrong. Please try again.',
      },
      { status: upstream.ok ? 502 : upstream.status },
    );
  }

  const response = NextResponse.json({ status: 'success' });
  setAuthCookie(response, body.token);
  return response;
}

export const backendUnavailable = () =>
  NextResponse.json(
    {
      status: 'error',
      message: 'The server is not available right now. Please try again later.',
    },
    { status: 502 },
  );
