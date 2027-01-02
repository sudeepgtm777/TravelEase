import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const positiveInt = (fallback: number) =>
  z.coerce.number().int().positive().default(fallback);

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: positiveInt(4000),

  // DATABASE may contain a <PASSWORD> placeholder, filled from DATABASE_PASSWORD.
  DATABASE: z.string(),
  DATABASE_PASSWORD: z.string().optional(),

  JWT_SECRET: z.string(),
  JWT_EXPIRES_IN: z.string().default('90d'),

  // Google login. The secret must never reach the browser.
  GOOGLE_CLIENT_ID: z
    .string()
    // Browsers add "http://" when the ID is copied as a link.
    .transform((value) => value.trim().replace(/^https?:\/\/|\/$/g, ''))
    .optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  // Google accounts that become admin when they log in, comma separated.
  ADMIN_EMAILS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.email('must be email addresses separated by commas'))),

  // Public address of the Next.js site, used for Google login, emails and
  // Stripe redirects.
  FRONTEND_URL: z.url().default('http://localhost:3000'),
  // Public address of the admin panel, used for its Google login.
  ADMIN_URL: z.url().optional(),
  CORS_ORIGINS: z.string().default(''),

  // Shared with the frontend server so it can tell us each visitor's address.
  PROXY_SHARED_SECRET: z.string().optional(),
  RATE_LIMIT_API_MAX: positiveInt(1000),
  RATE_LIMIT_LOGIN_MAX: positiveInt(10),

  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // Tour photos. Vercel adds one of these when a Blob store is connected;
  // without them, photos are saved in public/img/tours.
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  BLOB_STORE_ID: z.string().optional(),

  EMAIL_FROM: z.string().optional(),
  EMAIL_HOST: z.string().optional(),
  EMAIL_PORT: z.coerce.number().optional(),
  EMAIL_USERNAME: z.string().optional(),
  EMAIL_PASSWORD: z.string().optional(),

  BREVO_HOST: z.string().optional(),
  BREVO_PORT: z.coerce.number().optional(),
  BREVO_USER: z.string().optional(),
  BREVO_PASSWORD: z.string().optional(),

  // Sends the codes that verify an email address. The key must stay secret.
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.email().optional(),
});

// "KEY=" in a .env file means "not set", not "set to an empty string".
const provided = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value?.trim()),
);

const parsed = envSchema.safeParse(provided);

if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(
    `Missing or invalid environment variables:\n${problems}\nCheck backend/.env (see .env.example).`,
  );
}

const withoutSlash = (url: string) => url.replace(/\/$/, '');

// A deployed API must never send people to localhost.
const adminUrl =
  parsed.data.ADMIN_URL ??
  (process.env.VERCEL ? undefined : 'http://localhost:3001');

export const env = {
  ...parsed.data,
  FRONTEND_URL: withoutSlash(parsed.data.FRONTEND_URL),
  ADMIN_URL: adminUrl && withoutSlash(adminUrl),
};

export const isProduction = env.NODE_ENV === 'production';
