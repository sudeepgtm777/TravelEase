import type { Metadata } from 'next';
import SignupForm from '@/components/auth/SignupForm';

export const metadata: Metadata = { title: 'Create your account' };

export default function SignupPage() {
  return (
    <main className="main">
      <div className="signup-form">
        <h2 className="heading-secondary ma-bt-lg">Create your account</h2>
        <SignupForm />
      </div>
    </main>
  );
}
