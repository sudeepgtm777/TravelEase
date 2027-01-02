import type { Metadata } from 'next';
import SetPasswordForm from '@/components/auth/SetPasswordForm';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Choose a password' };

export default async function SetPasswordPage({
  searchParams,
}: PageProps<'/set-password'>) {
  const { purpose, returnUrl } = await searchParams;
  const reset = purpose === 'reset';
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">
          {reset ? 'Choose a new password' : 'Choose a password'}
        </h2>
        <SetPasswordForm
          purpose={reset ? 'reset' : 'signup'}
          returnUrl={safeReturnUrl(returnUrl)}
        />
      </div>
    </main>
  );
}
