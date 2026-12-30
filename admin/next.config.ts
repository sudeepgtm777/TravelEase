import type { NextConfig } from 'next';
import { getBackendApiUrl } from './lib/backend-url';

const securityHeaders = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // Photos that are not in Vercel Blob or at Google live with the backend.
  // These URLs are fixed when the app is built.
  async rewrites() {
    const { origin } = new URL(getBackendApiUrl());
    return ['/img/tours/:path*', '/img/users/:path*'].map((source) => ({
      source,
      destination: `${origin}${source}`,
    }));
  },
};

export default nextConfig;
