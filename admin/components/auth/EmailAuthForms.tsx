'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useState } from 'react';
import Field from '@/components/shared/Field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi, errorMessage } from '@/lib/axios';

function Alert({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      className="border-destructive/30 bg-destructive/5 text-destructive rounded-md border p-3 text-sm"
    >
      {error}
    </p>
  );
}

function useSubmit() {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };
  return { error, busy, run, setError };
}

export function EmailLoginForm({ returnUrl }: { returnUrl: string }) {
  const router = useRouter();
  const { error, busy, run } = useSubmit();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    return run(async () => {
      const { data: body } = await authApi.post('/login', {
        email: data.get('email'),
        password: data.get('password'),
        returnUrl,
      });
      router.push(body.returnUrl ?? '/');
      router.refresh();
    });
  };

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <Alert error={error} />
      <Field label="Email address">
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Password">
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      <Button type="submit" disabled={busy}>
        Log in
      </Button>
      <p className="text-muted-foreground text-center text-sm">
        <Link
          className="text-primary no-underline hover:opacity-80"
          href={`/signup?returnUrl=${encodeURIComponent(returnUrl)}`}
        >
          Create an admin account
        </Link>
        {' · '}
        <Link className="text-primary no-underline hover:opacity-80" href="/forgot-password">
          Forgot password?
        </Link>
      </p>
    </form>
  );
}

export function SignupForm({ returnUrl }: { returnUrl: string }) {
  const router = useRouter();
  const { error, busy, run } = useSubmit();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '');
    const name = String(data.get('name') ?? '');
    return run(async () => {
      await authApi.post('/signup', { name, email });
      sessionStorage.setItem('signup-name', name);
      router.push(
        `/verify-email?${new URLSearchParams({ email, purpose: 'signup', returnUrl })}`,
      );
    });
  };

  return (
    <AuthForm error={error} onSubmit={submit}>
      <Field label="Your name">
        <Input name="name" autoComplete="name" required />
      </Field>
      <Field label="Email address">
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Button type="submit" disabled={busy}>
        Send code
      </Button>
    </AuthForm>
  );
}

export function VerifyEmailForm({
  email,
  purpose,
  returnUrl,
}: {
  email: string;
  purpose: 'signup' | 'reset';
  returnUrl: string;
}) {
  const router = useRouter();
  const { error, busy, run } = useSubmit();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get('code');
    return run(async () => {
      await authApi.post('/verify-email', { email, code, purpose });
      router.push(
        `/set-password?${new URLSearchParams({ purpose, returnUrl })}`,
      );
    });
  };

  const resend = () =>
    run(async () => {
      if (purpose === 'signup') {
        const name = sessionStorage.getItem('signup-name');
        if (!name) throw new Error('missing name');
        await authApi.post('/signup', { name, email });
      } else {
        await authApi.post('/forgot-password', { email });
      }
    });

  return (
    <AuthForm error={error} onSubmit={submit}>
      <p className="text-muted-foreground text-sm">
        We sent a 6-digit code to {email}.
      </p>
      <Field label="Code">
        <Input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
        />
      </Field>
      <Button type="submit" disabled={busy}>
        Verify
      </Button>
      <Button type="button" variant="ghost" disabled={busy} onClick={resend}>
        Send a new code
      </Button>
    </AuthForm>
  );
}

export function SetPasswordForm({
  purpose,
  returnUrl,
}: {
  purpose: 'signup' | 'reset';
  returnUrl: string;
}) {
  const router = useRouter();
  const { error, busy, run, setError } = useSubmit();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') ?? '');
    if (password !== data.get('passwordConfirm')) {
      setError('The two passwords are not the same.');
      return;
    }
    return run(async () => {
      const path = purpose === 'reset' ? '/reset-password' : '/set-password';
      const { data: body } = await authApi.post(path, { password, returnUrl });
      router.push(body.returnUrl ?? '/');
      router.refresh();
    });
  };

  return (
    <AuthForm error={error} onSubmit={submit}>
      <Field label="Password">
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>
      <Field label="Password again">
        <Input
          name="passwordConfirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>
      <Button type="submit" disabled={busy}>
        Save password
      </Button>
    </AuthForm>
  );
}

export function ForgotPasswordForm() {
  const router = useRouter();
  const { error, busy, run } = useSubmit();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') ?? '');
    return run(async () => {
      await authApi.post('/forgot-password', { email });
      router.push(
        `/verify-email?${new URLSearchParams({ email, purpose: 'reset' })}`,
      );
    });
  };

  return (
    <AuthForm error={error} onSubmit={submit}>
      <Field label="Email address">
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Button type="submit" disabled={busy}>
        Send code
      </Button>
    </AuthForm>
  );
}

function AuthForm({
  error,
  onSubmit,
  children,
}: {
  error?: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <Alert error={error} />
      {children}
    </form>
  );
}
