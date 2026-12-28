import { authenticate } from '@/lib/server/auth-response';

export const PATCH = async (
  request: Request,
  { params }: RouteContext<'/api/auth/reset-password/[token]'>,
) => {
  const { token } = await params;
  return authenticate(
    request,
    'PATCH',
    `/users/resetPassword/${encodeURIComponent(token)}`,
  );
};
