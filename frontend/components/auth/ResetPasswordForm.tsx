'use client';

import { PasswordField } from './FormField';
import { useAuthForm } from './useAuthForm';

export default function ResetPasswordForm({ token }: { token: string }) {
  const { busy, submit } = useAuthForm({
    method: 'PATCH',
    url: `/reset-password/${encodeURIComponent(token)}`,
    successMessage: 'Password changed. You are now logged in.',
    redirectTo: '/',
  });

  return (
    <form className="form" method="post" onSubmit={submit}>
      <PasswordField
        id="password"
        label="New password"
        autoComplete="new-password"
      />
      <PasswordField
        id="password-confirm"
        name="passwordConfirm"
        label="Confirm password"
        groupClassName="ma-bt-md"
        autoComplete="new-password"
      />
      <div className="form__group">
        <button type="submit" className="btn btn--green" disabled={busy}>
          Save password
        </button>
      </div>
    </form>
  );
}
