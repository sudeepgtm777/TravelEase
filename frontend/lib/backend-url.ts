const LOCAL_BACKEND = 'http://localhost:4000/api/v1';

/** Base URL of the Express API, including `/api/v1` and without a trailing slash. */
export function getBackendApiUrl(): string {
  const url = process.env.BACKEND_API_URL?.trim();
  if (url) return url.replace(/\/+$/, '');

  // A deployed site must never fall back to localhost.
  if (process.env.VERCEL) {
    throw new Error('BACKEND_API_URL must be set to the URL of the API.');
  }
  return LOCAL_BACKEND;
}
