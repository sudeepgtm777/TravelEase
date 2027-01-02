'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import FormField from '@/components/account/FormField';
import { authApi, errorMessage } from '@/lib/axios';

export default function EmailLoginForm({ returnUrl }: { returnUrl: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      const { data: body } = await authApi.post('/login', {
        email: data.get('email'),
        password: data.get('password'),
        returnUrl,
      });
      router.push(body.returnUrl ?? '/');
      router.refresh();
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
      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
      />
      <div className="form__group right">
        <button className="btn btn--green" disabled={busy}>
          Log in
        </button>
      </div>
      <p className="form__hint login-form__links">
        <Link href={`/signup?returnUrl=${encodeURIComponent(returnUrl)}`}>
          Create an account
        </Link>
        {' · '}
        <Link href="/forgot-password">Forgot password?</Link>
      </p>
    </form>
  );
}
