'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import FormField from '@/components/auth/FormField';
import { showAlert } from '@/lib/alerts';
import { api, errorMessage } from '@/lib/axios';
import type { User } from '@/lib/types';

export default function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const photo = data.get('photo');
    // Browsers send an empty file when none was chosen.
    if (photo instanceof File && photo.size === 0) data.delete('photo');

    setBusy(true);
    try {
      await api.patch('/users/updateMe', data);
      form.querySelector<HTMLInputElement>('#photo')!.value = '';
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
        label="Email address"
        type="email"
        defaultValue={user.email}
        autoComplete="email"
        groupClassName="ma-bt-md"
      />
      <div className="form__group form__photo-upload">
        <img
          className="form__user-photo"
          src={`/img/users/${user.photo}`}
          alt="Your current photo"
        />
        <input
          className="form__upload"
          type="file"
          accept="image/*"
          id="photo"
          name="photo"
        />
        <label htmlFor="photo">Choose new Photo</label>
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
