import 'server-only';

/**
 * The visitor's address. Vercel and common reverse proxies set `x-real-ip`
 * themselves; `x-forwarded-for` is the fallback, where the visitor comes first.
 */
function clientIpFrom(headers: Headers): string | undefined {
  return (
    headers.get('x-real-ip')?.trim() ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    undefined
  );
}

/**
 * Tells the backend which visitor a request is for. Without this every visitor
 * would share one rate limit, because all requests come from this server.
 * The backend only believes the address when the shared secret matches.
 */
export function applyClientIp(outgoing: Headers, incoming: Headers): void {
  const ip = clientIpFrom(incoming);
  const secret = process.env.PROXY_SHARED_SECRET;
  if (!ip || !secret) return;
  outgoing.set('x-travelease-client-ip', ip);
  outgoing.set('x-travelease-proxy-secret', secret);
}
