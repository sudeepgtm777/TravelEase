import type { Metadata } from 'next';
import ResetPasswordForm from '@/components/auth/ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Reset password',
  // The address contains a secret token, so it must not be sent to other sites.
  referrer: 'no-referrer',
  robots: { index: false },
};

export default async function ResetPasswordPage({
  params,
}: PageProps<'/reset-password/[token]'>) {
  const { token } = await params;
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Choose a new password</h2>
        <ResetPasswordForm token={token} />
      </div>
    </main>
  );
}
