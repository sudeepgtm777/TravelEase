import type { Metadata } from 'next';
import EmailLoginForm from '@/components/auth/EmailLoginForm';
import GoogleLoginButton from '@/components/auth/GoogleLoginButton';
import { loginErrorMessage } from '@/lib/login-errors';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Login into account' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { returnUrl, error } = await searchParams;
  const message = loginErrorMessage(error);
  const next = safeReturnUrl(returnUrl);
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Log into your account</h2>
        {message && (
          <p className="form__hint form__hint--error ma-bt-md" role="alert">
            {message}
          </p>
        )}
        <GoogleLoginButton returnUrl={next} />
        <p className="form__hint login-form__or">or use your email</p>
        <EmailLoginForm returnUrl={next} />
      </div>
    </main>
  );
}
