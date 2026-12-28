import axios, { isAxiosError } from 'axios';
import { loginUrl } from './return-url';

/** The Express API, reached through this site so the login cookie stays private. */
export const api = axios.create({ baseURL: '/api/backend' });

/** Login, sign-up and password routes, which set or clear the login cookie. */
export const authApi = axios.create({ baseURL: '/api/auth' });

// On authApi a 401 means "wrong password", so only the API sends people to log in.
api.interceptors.response.use(undefined, (error) => {
  if (isAxiosError(error) && error.response?.status === 401) {
    const { pathname, search } = window.location;
    window.location.assign(loginUrl(pathname + search));
  }
  return Promise.reject(error);
});

export function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const message: unknown = error.response?.data?.message;
    if (typeof message === 'string' && message) return message;
    if (!error.response) return 'Could not reach the server. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
