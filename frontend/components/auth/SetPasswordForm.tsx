'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import FormField from '@/components/account/FormField';
import { authApi, errorMessage } from '@/lib/axios';

export default function SetPasswordForm({
  purpose,
  returnUrl,
}: {
  purpose: 'signup' | 'reset';
  returnUrl: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') ?? '');
    if (password !== data.get('passwordConfirm')) {
      setError('The two passwords are not the same.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const path = purpose === 'reset' ? '/reset-password' : '/set-password';
      const { data: body } = await authApi.post(path, { password, returnUrl });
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
      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        minLength={8}
      />
      <FormField
        id="passwordConfirm"
        label="Password again"
        type="password"
        autoComplete="new-password"
        minLength={8}
      />
      <div className="form__group right">
        <button className="btn btn--green" disabled={busy}>
          Save password
        </button>
      </div>
    </form>
  );
}
