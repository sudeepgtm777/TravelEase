import type { Metadata } from 'next';
import LoginForm from '@/components/auth/LoginForm';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Login into account' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { returnUrl } = await searchParams;
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Log into your account</h2>
        <LoginForm returnUrl={safeReturnUrl(returnUrl)} />
      </div>
    </main>
  );
}
