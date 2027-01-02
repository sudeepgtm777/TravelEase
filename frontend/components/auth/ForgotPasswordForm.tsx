'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import FormField from '@/components/account/FormField';
import { authApi, errorMessage } from '@/lib/axios';

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') ?? '');
    setBusy(true);
    setError(undefined);
    try {
      await authApi.post('/forgot-password', { email });
      const next = new URLSearchParams({ email, purpose: 'reset' });
      router.push(`/verify-email?${next}`);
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
      <FormField id="email" label="Email address" type="email" autoComplete="email" />
      <div className="form__group right">
        <button className="btn btn--green" disabled={busy}>
          Send code
        </button>
      </div>
    </form>
  );
}
