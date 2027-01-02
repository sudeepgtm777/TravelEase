import type { Metadata } from 'next';
import AuthCard from '@/components/auth/AuthCard';
import { SetPasswordForm } from '@/components/auth/EmailAuthForms';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Choose a password' };

export default async function SetPasswordPage({
  searchParams,
}: PageProps<'/set-password'>) {
  const { purpose, returnUrl } = await searchParams;
  const reset = purpose === 'reset';
  return (
    <AuthCard title={reset ? 'Choose a new password' : 'Choose a password'}>
      <SetPasswordForm
        purpose={reset ? 'reset' : 'signup'}
        returnUrl={safeReturnUrl(returnUrl)}
      />
    </AuthCard>
  );
}
