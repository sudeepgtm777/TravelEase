import type { Metadata } from 'next';
import AuthCard from '@/components/auth/AuthCard';
import { ForgotPasswordForm } from '@/components/auth/EmailAuthForms';

export const metadata: Metadata = { title: 'Forgot password' };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot your password?"
      text="Enter your email and we will send a code if an admin account exists."
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
