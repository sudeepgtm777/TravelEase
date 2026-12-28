const BASE = 'http://travelease.invalid';

/**
 * Where to go after logging in. Only paths on this site are accepted, so a
 * crafted login link cannot send people to another website.
 */
export function safeReturnUrl(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/';
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return '/';
    // Checked again because "/.//host" only becomes "//host" once normalised.
    const path = url.pathname + url.search + url.hash;
    return path.startsWith('//') ? '/' : path;
  } catch {
    return '/';
  }
}

export const loginUrl = (returnUrl: string): string =>
  `/login?returnUrl=${encodeURIComponent(returnUrl)}`;
