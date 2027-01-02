import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthCard from '@/components/auth/AuthCard';
import { VerifyEmailForm } from '@/components/auth/EmailAuthForms';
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
    <AuthCard title="Verify your email">
      <VerifyEmailForm
        email={email}
        purpose={purpose}
        returnUrl={safeReturnUrl(returnUrl)}
      />
    </AuthCard>
  );
}
