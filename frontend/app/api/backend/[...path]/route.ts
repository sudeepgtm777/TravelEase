import { proxyToBackend } from '@/lib/server/backend-proxy';

type Context = RouteContext<'/api/backend/[...path]'>;

const handler = async (request: Request, { params }: Context) =>
  proxyToBackend(request, (await params).path);

export {
  handler as DELETE,
  handler as GET,
  handler as PATCH,
  handler as POST,
};
