import { verifyEmailStep } from '@/lib/server/email-auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return verifyEmailStep({
    email: body.email,
    code: body.code,
    purpose: body.purpose,
  });
}
