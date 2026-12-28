import type { Metadata } from 'next';
import GoogleLoginButton from '@/components/auth/GoogleLoginButton';
import { loginErrorMessage } from '@/lib/login-errors';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Login into account' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { returnUrl, error } = await searchParams;
  const message = loginErrorMessage(error);
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Log into your account</h2>
        {message && (
          <p className="form__hint form__hint--error ma-bt-md" role="alert">
            {message}
          </p>
        )}
        <GoogleLoginButton returnUrl={safeReturnUrl(returnUrl)} />
        <p className="form__hint login-form__note">
          New here? Your account is created the first time you log in.
        </p>
      </div>
    </main>
  );
}
