'use client';

import Link from 'next/link';
import FormField, { PasswordField } from './FormField';
import { useAuthForm } from './useAuthForm';

export default function LoginForm({ returnUrl }: { returnUrl: string }) {
  const { busy, submit } = useAuthForm({
    method: 'POST',
    url: '/login',
    successMessage: 'Logged In',
    redirectTo: returnUrl,
  });

  return (
    <form className="form form--login" method="post" onSubmit={submit}>
      <FormField
        id="email"
        label="Email address"
        type="email"
        placeholder="Your email@.com"
        autoComplete="email"
      />
      <PasswordField
        id="password"
        label="Password"
        groupClassName="ma-bt-md"
        autoComplete="current-password"
      />
      <div className="form__group">
        <button type="submit" className="btn btn--green" disabled={busy}>
          Login
        </button>
        <Link className="forgot-password-link" href="/forgot-password">
          Forgot password?
        </Link>
      </div>
    </form>
  );
}
