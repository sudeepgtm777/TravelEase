'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import UserPhoto from '@/components/UserPhoto';
import { showAlert } from '@/lib/alerts';
import { api, errorMessage } from '@/lib/axios';
import type { User } from '@/lib/types';
import FormField from './FormField';

export default function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name');
    setBusy(true);
    try {
      await api.patch('/users/updateMe', { name });
      showAlert('success', 'Settings updated successfully!');
      router.refresh();
    } catch (error) {
      showAlert('error', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form form-user-data" method="post" onSubmit={submit}>
      <FormField
        id="name"
        label="Name"
        type="text"
        defaultValue={user.name}
        autoComplete="name"
      />
      <FormField
        id="email"
        label="Email address (from your Google account)"
        type="email"
        value={user.email}
        readOnly
        groupClassName="ma-bt-md"
      />
      <div className="form__group form__photo">
        <UserPhoto
          className="form__user-photo"
          photo={user.photo}
          alt="Your photo"
        />
        <span>Your photo comes from your Google account.</span>
      </div>
      <div className="form__group right">
        <button
          type="submit"
          className="btn btn--small btn--green"
          disabled={busy}
        >
          Save settings
        </button>
      </div>
    </form>
  );
}
