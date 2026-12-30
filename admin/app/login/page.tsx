import type { Metadata } from 'next';
import GoogleIcon from '@/components/layout/GoogleIcon';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { loginErrorMessage } from '@/lib/login-errors';
import { safeReturnUrl } from '@/lib/return-url';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { returnUrl, error } = await searchParams;
  const message = loginErrorMessage(error);
  const target = encodeURIComponent(safeReturnUrl(returnUrl));

  return (
    <main className="bg-muted flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm py-8">
        <CardHeader className="justify-items-center text-center">
          <img src="/logo.png" alt="TravelEase" className="size-36" />
          <CardTitle className="text-xl">
            <h1>Admin panel</h1>
          </CardTitle>
          <CardDescription>
            Log in with a Google account that has admin access.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {message && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/5 text-destructive rounded-md border p-3 text-sm"
            >
              {message}
            </p>
          )}
          <Button variant="outline" size="lg" asChild>
            {/* Not next/link: prefetching it would start a login by itself. */}
            <a href={`/api/auth/google?returnUrl=${target}`}>
              <GoogleIcon />
              Continue with Google
            </a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
