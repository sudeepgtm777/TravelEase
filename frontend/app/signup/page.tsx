import type { Metadata } from 'next';
import SignupForm from '@/components/auth/SignupForm';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Create your account' };

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const { returnUrl } = await searchParams;
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Create your account</h2>
        <p className="form__hint ma-bt-md">
          We will send a code to your email. You choose a password after that.
        </p>
        <SignupForm returnUrl={safeReturnUrl(returnUrl)} />
      </div>
    </main>
  );
}
