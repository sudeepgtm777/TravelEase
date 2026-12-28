'use client';

import { type FormEvent, useState } from 'react';
import { showAlert } from '@/lib/alerts';
import { api, errorMessage } from '@/lib/axios';
import FormField from './FormField';

export default function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');
    setBusy(true);
    try {
      await api.post('/users/forgotPassword', { email });
      setSent(true);
    } catch (error) {
      showAlert('error', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <p className="form__hint" role="status">
        Check your email for a link to reset your password. It is valid for 10
        minutes.
      </p>
    );
  }

  return (
    <form className="form" method="post" onSubmit={submit}>
      <FormField
        id="email"
        label="Email address"
        type="email"
        placeholder="Your email@.com"
        autoComplete="email"
        groupClassName="ma-bt-md"
      />
      <div className="form__group">
        <button type="submit" className="btn btn--green" disabled={busy}>
          {busy ? 'Sending...' : 'Send reset link'}
        </button>
      </div>
    </form>
  );
}
