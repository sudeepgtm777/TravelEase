import { authenticate } from '@/lib/server/auth-response';

export const POST = (request: Request) =>
  authenticate(request, 'POST', '/users/signup');
