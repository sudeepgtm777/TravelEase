'use client';

import FormField, { PasswordField } from './FormField';
import { useAuthForm } from './useAuthForm';

export default function SignupForm() {
  const { busy, submit } = useAuthForm({
    method: 'POST',
    url: '/signup',
    successMessage: 'Account created successfully!',
    redirectTo: '/',
  });

  return (
    <form className="form form--signup" method="post" onSubmit={submit}>
      <FormField
        id="name"
        label="Your name"
        type="text"
        placeholder="Enter Your name"
        autoComplete="name"
      />
      <FormField
        id="email"
        label="Email address"
        type="email"
        placeholder="Your email.com"
        autoComplete="email"
      />
      <PasswordField
        id="password"
        label="Password"
        groupClassName="ma-bt-md"
        autoComplete="new-password"
      />
      <PasswordField
        id="password-confirm"
        name="passwordConfirm"
        label="Confirm password"
        groupClassName="ma-bt-md"
        autoComplete="new-password"
      />
      <div className="form__group">
        <button type="submit" className="btn btn--green" disabled={busy}>
          Sign Up
        </button>
      </div>
    </form>
  );
}
