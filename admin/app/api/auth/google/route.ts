import { randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { safeReturnUrl } from '@/lib/return-url';
import { backendFetch } from '@/lib/server/backend';
import {
  loginErrorFor,
  redirectTo,
  redirectToLogin,
  saveAttempt,
} from '@/lib/server/google-login';

/** Starts a login: remembers the attempt, then sends the visitor to Google. */
export async function GET(request: NextRequest) {
  const returnUrl = safeReturnUrl(request.nextUrl.searchParams.get('returnUrl'));
  const state = randomBytes(32).toString('base64url');

  try {
    const upstream = await backendFetch(
      `/users/google/url?app=admin&state=${state}`,
    );
    const body = await upstream.json().catch(() => null);
    if (!upstream.ok || typeof body?.url !== 'string') {
      console.error('Could not start Google login:', body?.message);
      return redirectToLogin(
        loginErrorFor(upstream.ok ? 502 : upstream.status),
        returnUrl,
      );
    }

    const response = redirectTo(body.url);
    saveAttempt(response, { state, returnUrl });
    return response;
  } catch (error) {
    console.error('Could not reach the API:', error);
    return redirectToLogin('unavailable', returnUrl);
  }
}
