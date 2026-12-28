'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { showAlert } from '@/lib/alerts';
import { authApi, errorMessage } from '@/lib/axios';

interface AuthFormOptions {
  method: 'POST' | 'PATCH';
  url: string;
  successMessage: string;
  redirectTo: string;
}

/** Submits a form that logs the visitor in, then opens the next page. */
export function useAuthForm(options: AuthFormOptions) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      await authApi.request({ method: options.method, url: options.url, data });
      showAlert('success', options.successMessage);
      router.push(options.redirectTo);
      // The header is part of the layout and must pick up the new login.
      router.refresh();
    } catch (error) {
      showAlert('error', errorMessage(error));
      setBusy(false);
    }
  };

  return { busy, submit };
}
