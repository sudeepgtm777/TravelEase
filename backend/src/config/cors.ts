import type { CorsOptions } from 'cors';
import { env } from './env';

const allowedOrigins = [
  env.FRONTEND_URL,
  ...env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
];

// The website reaches this API through its own server, so CORS only matters for
// other browser clients. Origins that are not listed simply get no CORS headers.
export const corsOptions: CorsOptions = { origin: allowedOrigins };
