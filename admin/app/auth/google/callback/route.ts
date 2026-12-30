import type { NextRequest } from 'next/server';
import { setAuthCookie } from '@/lib/server/auth-session';
import { backendFetch } from '@/lib/server/backend';
import {
  clearAttempt,
  loginErrorFor,
  readAttempt,
  redirectTo,
  redirectToLogin,
  sameState,
} from '@/lib/server/google-login';

async function finishLogin(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const attempt = readAttempt(request);
  if (!attempt || !sameState(attempt.state, params.get('state'))) {
    return redirectToLogin('expired', attempt?.returnUrl ?? '/');
  }

  const { returnUrl } = attempt;
  const code = params.get('code');
  if (!code) {
    const cancelled = params.get('error') === 'access_denied';
    return redirectToLogin(cancelled ? 'cancelled' : 'failed', returnUrl);
  }

  try {
    const upstream = await backendFetch('/users/google', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, app: 'admin' }),
    });
    const body = await upstream.json().catch(() => null);
    if (!upstream.ok || typeof body?.token !== 'string') {
      return redirectToLogin(
        loginErrorFor(upstream.ok ? 502 : upstream.status),
        returnUrl,
      );
    }

    const response = redirectTo(returnUrl);
    setAuthCookie(response, body.token);
    return response;
  } catch (error) {
    console.error('Could not reach the API:', error);
    return redirectToLogin('unavailable', returnUrl);
  }
}

/** Google sends the visitor back here. Each attempt can be used only once. */
export async function GET(request: NextRequest) {
  const response = await finishLogin(request);
  clearAttempt(response);
  return response;
}
