import { authenticate } from '@/lib/server/auth-response';

export const PATCH = (request: Request) =>
  authenticate(request, 'PATCH', '/users/updatePassword');
