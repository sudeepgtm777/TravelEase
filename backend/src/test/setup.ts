/**
 * Test environment. Integration tests need a MongoDB they can erase:
 *
 *   TEST_DATABASE=mongodb://127.0.0.1:27017/travelease_test npm test
 *
 * The values below replace anything in backend/.env, so tests can never reach
 * the real database, Stripe account or mail server.
 */
export const TEST_DATABASE = process.env.TEST_DATABASE;

if (TEST_DATABASE && !/\/[^/?]*test[^/?]*(\?|$)/.test(TEST_DATABASE)) {
  throw new Error(
    'The TEST_DATABASE name must contain "test": it gets erased.',
  );
}

Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE: TEST_DATABASE ?? 'mongodb://127.0.0.1:1/unused_test',
  DATABASE_PASSWORD: '',
  JWT_SECRET: 'test-secret',
  JWT_EXPIRES_IN: '1h',
  FRONTEND_URL: 'https://site.example',
  ADMIN_URL: 'https://admin.example/',
  PROXY_SHARED_SECRET: 'proxy-secret',
  RATE_LIMIT_API_MAX: '100000',
  RATE_LIMIT_LOGIN_MAX: '3',
  GOOGLE_CLIENT_ID: 'http://test-client.apps.googleusercontent.com/',
  GOOGLE_CLIENT_SECRET: 'fake-secret',
  ADMIN_EMAILS: 'Boss@gmail.com, second@gmail.com',
  BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_teststore_secret',
  STRIPE_SECRET_KEY: 'sk_test_fake',
  STRIPE_WEBHOOK_SECRET: 'whsec_fake',
  EMAIL_HOST: '127.0.0.1',
  EMAIL_PORT: '1',
  RESEND_API_KEY: 're_test_key',
  RESEND_FROM_EMAIL: 'TravelEase@example.com',
});
