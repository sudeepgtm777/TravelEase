import { startEmailStep } from '@/lib/server/email-auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return startEmailStep('/users/signup', {
    name: body.name,
    email: body.email,
  });
}
