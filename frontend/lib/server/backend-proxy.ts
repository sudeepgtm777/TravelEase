import 'server-only';
import { NextResponse } from 'next/server';
import { backendUnavailable } from './auth-response';
import { backendFetch } from './backend';

const FORWARDED_REQUEST_HEADERS = ['accept', 'accept-language', 'content-type'];
const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'ratelimit',
  'ratelimit-policy',
  'retry-after',
];

/**
 * These answer with a login token, so the browser must use /api/auth instead,
 * which keeps the token in an httpOnly cookie.
 */
const TOKEN_ROUTES = new Set(['login', 'signup', 'resetpassword', 'updatepassword']);

const notFound = () =>
  NextResponse.json({ status: 'fail', message: 'Not found' }, { status: 404 });

export async function proxyToBackend(
  request: Request,
  segments: string[],
): Promise<Response> {
  if (segments.some((part) => part === '.' || part === '..')) return notFound();
  if (
    segments[0]?.toLowerCase() === 'users' &&
    TOKEN_ROUTES.has(segments[1]?.toLowerCase())
  ) {
    return notFound();
  }

  const path = `/${segments.map(encodeURIComponent).join('/')}`;
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let upstream: Response;
  try {
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    upstream = await backendFetch(`${path}${new URL(request.url).search}`, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
    });
  } catch (error) {
    console.error('Could not reach the API:', error);
    return backendUnavailable();
  }

  const responseHeaders = new Headers({ 'cache-control': 'no-store' });
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }

  // Responses with these statuses are not allowed to have a body.
  const empty = [204, 205, 304].includes(upstream.status);
  return new Response(empty ? null : upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
