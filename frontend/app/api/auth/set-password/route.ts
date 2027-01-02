import { finishEmailStep } from '@/lib/server/email-auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return finishEmailStep('/users/set-password', body.password, body.returnUrl);
}
