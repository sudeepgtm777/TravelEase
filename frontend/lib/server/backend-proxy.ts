import 'server-only';
import { NextResponse } from 'next/server';
import { backendUnavailable } from './backend-unavailable';
import { backendFetch } from './backend';

const FORWARDED_REQUEST_HEADERS = ['accept', 'accept-language', 'content-type'];
const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'ratelimit',
  'ratelimit-policy',
  'retry-after',
];

const notFound = () =>
  NextResponse.json({ status: 'fail', message: 'Not found' }, { status: 404 });

export async function proxyToBackend(
  request: Request,
  segments: string[],
): Promise<Response> {
  if (segments.some((part) => part === '.' || part === '..')) return notFound();
  // These answer with a login token or a setup token, which must never reach
  // the browser. The /api/auth routes keep those tokens in httpOnly cookies.
  const blocked = new Set([
    'google',
    'login',
    'verify-email',
    'set-password',
    'reset-password',
  ]);
  if (
    segments[0]?.toLowerCase() === 'users' &&
    blocked.has(segments[1]?.toLowerCase() ?? '')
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
