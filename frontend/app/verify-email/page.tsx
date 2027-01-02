import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import VerifyEmailForm from '@/components/auth/VerifyEmailForm';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Verify your email' };

export default async function VerifyEmailPage({
  searchParams,
}: PageProps<'/verify-email'>) {
  const { email, purpose, returnUrl } = await searchParams;
  if (typeof email !== 'string' || (purpose !== 'signup' && purpose !== 'reset')) {
    redirect('/login');
  }
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Verify your email</h2>
        <VerifyEmailForm
          email={email}
          purpose={purpose}
          returnUrl={safeReturnUrl(returnUrl)}
        />
      </div>
    </main>
  );
}
