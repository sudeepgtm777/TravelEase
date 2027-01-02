import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { safeReturnUrl } from '../return-url';
import { cookieOptions, setAuthCookie } from './auth-session';
import { backendFetch } from './backend';

const SETUP_COOKIE = 'email_setup';

const setupCookie = {
  ...cookieOptions,
  path: '/',
  maxAge: 15 * 60,
};

async function api(path: string, body: unknown) {
  const upstream = await backendFetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await upstream.json().catch(() => null);
  return { ok: upstream.ok, status: upstream.status, data };
}

const fail = (status: number, message: string) =>
  NextResponse.json({ status: 'fail', message }, { status });

/** Starts signup or a password reset. The code is sent by the API. */
export async function startEmailStep(
  path: '/users/signup' | '/users/forgot-password',
  body: Record<string, unknown>,
) {
  try {
    const result = await api(path, { ...body, app: 'website' });
    if (!result.ok) {
      return fail(result.status, result.data?.message ?? 'Please try again.');
    }
    return NextResponse.json({
      status: 'success',
      message: result.data?.message,
    });
  } catch {
    return fail(503, 'Could not reach the server. Please try again.');
  }
}

/** Checks the code and keeps the short setup token away from the browser. */
export async function verifyEmailStep(body: Record<string, unknown>) {
  try {
    const result = await api('/users/verify-email', { ...body, app: 'website' });
    if (!result.ok || typeof result.data?.setupToken !== 'string') {
      return fail(result.status, result.data?.message ?? 'Please try again.');
    }
    const response = NextResponse.json({ status: 'success' });
    response.cookies.set(SETUP_COOKIE, result.data.setupToken, setupCookie);
    return response;
  } catch {
    return fail(503, 'Could not reach the server. Please try again.');
  }
}

/** Sets or resets the password, then logs the person in. */
export async function finishEmailStep(
  path: '/users/set-password' | '/users/reset-password',
  password: unknown,
  returnUrl: unknown,
) {
  const jar = await cookies();
  const setupToken = jar.get(SETUP_COOKIE)?.value;
  if (!setupToken) return fail(401, 'That step has expired. Please start again.');

  try {
    const result = await api(path, {
      setupToken,
      password,
      app: 'website',
    });
    if (!result.ok || typeof result.data?.token !== 'string') {
      return fail(result.status, result.data?.message ?? 'Please try again.');
    }
    const response = NextResponse.json({
      status: 'success',
      returnUrl: safeReturnUrl(returnUrl),
    });
    setAuthCookie(response, result.data.token);
    response.cookies.set(SETUP_COOKIE, '', { ...setupCookie, maxAge: 0 });
    return response;
  } catch {
    return fail(503, 'Could not reach the server. Please try again.');
  }
}

export async function loginWithEmail(
  email: unknown,
  password: unknown,
  returnUrl: unknown,
) {
  try {
    const result = await api('/users/login', {
      email,
      password,
      app: 'website',
    });
    if (!result.ok || typeof result.data?.token !== 'string') {
      return fail(result.status, result.data?.message ?? 'Please try again.');
    }
    const response = NextResponse.json({
      status: 'success',
      returnUrl: safeReturnUrl(returnUrl),
    });
    setAuthCookie(response, result.data.token);
    return response;
  } catch {
    return fail(503, 'Could not reach the server. Please try again.');
  }
}
