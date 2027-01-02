import type { Metadata } from 'next';
import AuthCard from '@/components/auth/AuthCard';
import { EmailLoginForm } from '@/components/auth/EmailAuthForms';
import GoogleIcon from '@/components/layout/GoogleIcon';
import { Button } from '@/components/ui/button';
import { loginErrorMessage } from '@/lib/login-errors';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { returnUrl, error } = await searchParams;
  const message = loginErrorMessage(error);
  const next = safeReturnUrl(returnUrl);
  const target = encodeURIComponent(next);

  return (
    <AuthCard
      title="Admin panel"
      text="Log in with an admin account. Google and email both work."
    >
      {message && (
        <p
          role="alert"
          className="border-destructive/30 bg-destructive/5 text-destructive rounded-md border p-3 text-sm"
        >
          {message}
        </p>
      )}
      <Button variant="outline" size="lg" asChild>
        <a href={`/api/auth/google?returnUrl=${target}`}>
          <GoogleIcon />
          Continue with Google
        </a>
      </Button>
      <p className="text-muted-foreground text-center text-sm">or use your email</p>
      <EmailLoginForm returnUrl={next} />
    </AuthCard>
  );
}
