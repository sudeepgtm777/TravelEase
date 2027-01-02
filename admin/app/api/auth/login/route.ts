import { loginWithEmail } from '@/lib/server/email-auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return loginWithEmail(body.email, body.password, body.returnUrl);
}
