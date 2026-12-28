'use client';

import { type FormEvent, useState } from 'react';
import { PasswordField } from '@/components/auth/FormField';
import { showAlert } from '@/lib/alerts';
import { authApi, errorMessage } from '@/lib/axios';

export default function PasswordForm() {
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    try {
      await authApi.patch(
        '/update-password',
        Object.fromEntries(new FormData(form)),
      );
      form.reset();
      showAlert('success', 'Password updated successfully!');
    } catch (error) {
      showAlert('error', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form form-user-password" method="post" onSubmit={submit}>
      <PasswordField
        id="password-current"
        name="passwordCurrent"
        label="Current password"
        autoComplete="current-password"
      />
      <PasswordField
        id="password"
        label="New password"
        autoComplete="new-password"
      />
      <PasswordField
        id="password-confirm"
        name="passwordConfirm"
        label="Confirm password"
        autoComplete="new-password"
        groupClassName="ma-bt-lg"
      />
      <div className="form__group right">
        <button
          type="submit"
          className="btn btn--small btn--green btn--save-password"
          disabled={busy}
        >
          {busy ? 'Updating...' : 'Save password'}
        </button>
      </div>
    </form>
  );
}
