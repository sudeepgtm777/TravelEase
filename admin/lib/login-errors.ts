/** The login page only shows these texts, never text taken from its address. */
const LOGIN_ERRORS = {
  cancelled: 'Google login was cancelled.',
  expired: 'That login took too long or was interrupted. Please try again.',
  failed: 'Google could not log you in. Please try again.',
  no_access: 'This Google account has no admin access.',
  busy: 'Too many login attempts. Please try again in a few minutes.',
  unavailable: 'Login is not available right now. Please try again later.',
};

export type LoginError = keyof typeof LOGIN_ERRORS;

export const loginErrorMessage = (code: unknown): string | undefined =>
  typeof code === 'string' && Object.hasOwn(LOGIN_ERRORS, code)
    ? LOGIN_ERRORS[code as LoginError]
    : undefined;
