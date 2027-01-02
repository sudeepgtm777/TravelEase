import type { Metadata } from 'next';
import AuthCard from '@/components/auth/AuthCard';
import { SignupForm } from '@/components/auth/EmailAuthForms';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Create an admin account' };

export default async function SignupPage({
  searchParams,
}: PageProps<'/signup'>) {
  const { returnUrl } = await searchParams;
  return (
    <AuthCard
      title="Create an admin account"
      text="Only an address that is allowed to be admin can do this."
    >
      <SignupForm returnUrl={safeReturnUrl(returnUrl)} />
    </AuthCard>
  );
}
