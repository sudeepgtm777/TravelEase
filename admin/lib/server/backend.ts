import 'server-only';
import { cookies, headers } from 'next/headers';
import { getBackendApiUrl } from '../backend-url';
import { AUTH_TOKEN_COOKIE } from './auth-session';
import { applyClientIp } from './client-ip';

/** Calls the Express API on behalf of the current visitor. */
export async function backendFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const [jar, incoming] = await Promise.all([cookies(), headers()]);

  const outgoing = new Headers(init.headers);
  applyClientIp(outgoing, incoming);
  const token = jar.get(AUTH_TOKEN_COOKIE)?.value;
  if (token) outgoing.set('authorization', `Bearer ${token}`);

  return fetch(`${getBackendApiUrl()}${path}`, {
    ...init,
    headers: outgoing,
    cache: 'no-store',
  });
}

export class BackendError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'BackendError';
  }
}

/** Loads JSON for a server component, throwing BackendError on failure. */
export async function backendGet<T>(path: string): Promise<T> {
  const response = await backendFetch(path);
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new BackendError(
      body?.message ?? `The API answered with status ${response.status}`,
      response.status,
    );
  }
  return body as T;
}
