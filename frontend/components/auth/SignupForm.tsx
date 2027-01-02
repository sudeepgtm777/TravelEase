'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import FormField from '@/components/account/FormField';
import { authApi, errorMessage } from '@/lib/axios';

export default function SignupForm({ returnUrl }: { returnUrl: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '');
    setBusy(true);
    setError(undefined);
    try {
      await authApi.post('/signup', { name: data.get('name'), email });
      sessionStorage.setItem('signup-name', String(data.get('name') ?? ''));
      const next = new URLSearchParams({
        email,
        purpose: 'signup',
        returnUrl,
      });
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
      <FormField id="name" label="Your name" type="text" autoComplete="name" />
      <FormField id="email" label="Email address" type="email" autoComplete="email" />
      <div className="form__group right">
        <button className="btn btn--green" disabled={busy}>
          Send code
        </button>
      </div>
      <p className="form__hint login-form__links">
        Already have an account?{' '}
        <Link href={`/login?returnUrl=${encodeURIComponent(returnUrl)}`}>Log in</Link>
      </p>
    </form>
  );
}
