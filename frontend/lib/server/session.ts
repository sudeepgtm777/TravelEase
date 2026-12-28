import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { loginUrl } from '../return-url';
import type { User } from '../types';
import { AUTH_TOKEN_COOKIE } from './auth-session';
import { BackendError, backendGet } from './backend';

/** The logged-in user, or null for guests. Fetched once per page request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  if (!jar.has(AUTH_TOKEN_COOKIE)) return null;

  try {
    const { data } = await backendGet<{ data: { data: User } }>('/users/me');
    return data.data;
  } catch (error) {
    // The token expired, or the account was removed or linked to Google.
    if (error instanceof BackendError && error.status === 401) return null;
    throw error;
  }
});

/** For pages that need an account: sends guests to log in and back again. */
export async function requireUser(returnUrl: string): Promise<User> {
  return (await getCurrentUser()) ?? redirect(loginUrl(returnUrl));
}
