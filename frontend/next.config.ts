import { withMaptilerWorker } from '@maptiler/sdk/next';
import type { NextConfig } from 'next';
import { getBackendApiUrl } from './lib/backend-url';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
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
  // Accounts are created on the login page now; old links should still work.
  async redirects() {
    return [{ source: '/signup', destination: '/login', permanent: false }];
  },
  // Tour and user photos live with the backend, which handles uploads.
  // These URLs are fixed when the site is built.
  async rewrites() {
    const { origin } = new URL(getBackendApiUrl());
    return [
      {
        source: '/img/tours/:path*',
        destination: `${origin}/img/tours/:path*`,
      },
      {
        source: '/img/users/:path*',
        destination: `${origin}/img/users/:path*`,
      },
    ];
  },
};

export default withMaptilerWorker(nextConfig);
