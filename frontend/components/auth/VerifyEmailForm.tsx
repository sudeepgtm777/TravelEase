'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import FormField from '@/components/account/FormField';
import { authApi, errorMessage } from '@/lib/axios';

interface VerifyEmailFormProps {
  email: string;
  purpose: 'signup' | 'reset';
  returnUrl: string;
}

export default function VerifyEmailForm({
  email,
  purpose,
  returnUrl,
}: VerifyEmailFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get('code');
    setBusy(true);
    setError(undefined);
    try {
      await authApi.post('/verify-email', { email, code, purpose });
      const next = new URLSearchParams({ purpose, returnUrl });
      router.push(`/set-password?${next}`);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    setError(undefined);
    try {
      if (purpose === 'signup') {
        const name = sessionStorage.getItem('signup-name');
        if (!name) {
          setError('Go back and create the account again to get a new code.');
          return;
        }
        await authApi.post('/signup', { name, email });
      } else {
        await authApi.post('/forgot-password', { email });
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      {error && (
        <p className="form__hint form__hint--error ma-bt-md" role="alert">
          {error}
        </p>
      )}
      <p className="form__hint ma-bt-md">We sent a 6-digit code to {email}.</p>
      <FormField
        id="code"
        label="Code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
      />
      <div className="form__group right">
        <button className="btn btn--green" disabled={busy}>
          Verify
        </button>
      </div>
      <p className="form__hint login-form__links">
        <button type="button" className="login-form__text-button" onClick={resend}>
          Send a new code
        </button>
      </p>
    </form>
  );
}
