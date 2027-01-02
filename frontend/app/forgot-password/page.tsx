import type { Metadata } from 'next';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Forgot password' };

export default function ForgotPasswordPage() {
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Forgot your password?</h2>
        <p className="form__hint ma-bt-md">
          Enter your email and we will send a code if an account exists.
        </p>
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
