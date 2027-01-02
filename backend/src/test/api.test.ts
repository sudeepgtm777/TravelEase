import { TEST_DATABASE } from './setup';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import type { TokenPayload } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import sharp from 'sharp';
import type Stripe from 'stripe';
import { createApp } from '../app/createApp';
import { connectDB } from '../config/db';
import { BookingModel } from '../models/booking.model';
import { CancelledPaymentModel } from '../models/cancelledPayment.model';
import { ReviewModel } from '../models/review.model';
import { TourModel } from '../models/tour.model';
import { EmailCodeModel } from '../models/emailCode.model';
import { UserModel, type UserRole } from '../models/user.model';
import { recordPaidSession } from '../services/booking.service';
import { getGoogleClient } from '../services/google.service';
import * as otpEmail from '../services/otpEmail.service';
import { getStripe } from '../services/stripe.service';

const visitor = (ip: string, secret = 'proxy-secret') => ({
  'x-travelease-client-ip': ip,
  'x-travelease-proxy-secret': secret,
});

const skip = TEST_DATABASE ? false : 'set TEST_DATABASE to run these';

describe('API', { skip }, () => {
  let server: Server;
  let base: string;
  let visitors = 0;

  const call = async (
    method: string,
    path: string,
    options: {
      token?: string;
      body?: unknown;
      headers?: Record<string, string>;
    } = {},
  ) => {
    const { token, body, headers } = options;
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body instanceof FormData || body === undefined
          ? {}
          : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body:
        body === undefined ||
        body instanceof FormData ||
        typeof body === 'string'
          ? (body as BodyInit | undefined)
          : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };

  /** Makes Google answer every login with this identity. */
  const fakeGoogle = (identity: Partial<TokenPayload>) => {
    const google = getGoogleClient();
    mock.method(google, 'getToken', async () => ({
      tokens: { id_token: 'fake-id-token' },
    }));
    mock.method(google, 'verifyIdToken', async () => ({
      getPayload: () => ({ email_verified: true, ...identity }),
    }));
  };

  const googleLogin = (
    identity: Partial<TokenPayload>,
    // A new visitor each time, so refused logins do not add up across tests.
    headers = visitor(`198.51.100.${(visitors += 1)}`),
    app?: string,
  ) => {
    fakeGoogle(identity);
    return call('POST', '/api/v1/users/google', {
      body: { code: 'fake-code', app },
      headers,
    });
  };

  const adminLogin = (identity: Partial<TokenPayload>) =>
    googleLogin(identity, undefined, 'admin');

  const identityOf = (username: string) => ({
    sub: `google-${username}`,
    email: `${username}@gmail.com`,
    name: 'Test Person',
  });

  const login = async (username: string, role?: UserRole) => {
    const identity = identityOf(username);
    const { status, body } = await googleLogin(identity);
    assert.equal(status, 200);
    if (role) await UserModel.updateOne({ email: identity.email }, { role });
    return {
      token: body.token as string,
      id: body.data.user._id as string,
      email: identity.email,
    };
  };

  /** An account made before Google login, written the way it was stored then. */
  const oldAccount = async (username: string, extra = {}) => {
    const { insertedId } = await UserModel.collection.insertOne({
      name: 'Old Person',
      email: `${username}@gmail.com`,
      photo: 'old.jpg',
      role: 'user',
      password: 'old-hash',
      active: true,
      ...extra,
    } as never);
    return String(insertedId);
  };

  const me = (token: string) => call('GET', '/api/v1/users/me', { token });

  const createTour = (name: string, extra = {}) =>
    TourModel.create({
      name,
      duration: 5,
      maxGroupSize: 10,
      difficulty: 'easy',
      price: 5000,
      summary: 'A nice trek',
      imageCover: 'cover.jpg',
      startLocation: { type: 'Point', coordinates: [83.9, 28.2] },
      ...extra,
    });

  const paidSession = (id: string, tourId: string, userId: string) =>
    ({
      id,
      payment_status: 'paid',
      amount_total: 500000,
      metadata: { tourId, userId },
    }) as unknown as Stripe.Checkout.Session;

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    await Promise.all(
      [UserModel, TourModel, ReviewModel, BookingModel].map((m) =>
        m.syncIndexes(),
      ),
    );
    server = createApp().listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  beforeEach(async () => {
    mock.restoreAll();
    for (const model of [
      UserModel,
      TourModel,
      ReviewModel,
      BookingModel,
      CancelledPaymentModel,
      EmailCodeModel,
    ]) {
      await (model as mongoose.Model<unknown>).deleteMany();
    }
  });

  after(async () => {
    server?.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test('the Google address carries our client, state and return address', async () => {
    const state = 'a-random-state-value-123';
    const { body } = await call('GET', `/api/v1/users/google/url?state=${state}`);
    const url = new URL(body.url);
    assert.equal(url.origin, 'https://accounts.google.com');
    assert.deepEqual(
      ['client_id', 'state', 'redirect_uri', 'response_type'].map((key) =>
        url.searchParams.get(key),
      ),
      [
        'test-client.apps.googleusercontent.com',
        state,
        'https://site.example/auth/google/callback',
        'code',
      ],
    );
    assert.ok(!body.url.includes('fake-secret'));
    assert.equal((await call('GET', '/api/v1/users/google/url')).status, 400);
  });

  test('a first Google login creates an account and hides private fields', async () => {
    const { token, id } = await login('sitasharma');
    const { data } = (await me(token)).body.data;
    assert.deepEqual(Object.keys(data).sort(), [
      '_id',
      'email',
      'name',
      'photo',
      'role',
    ]);
    assert.equal(data.role, 'user');

    // The same Google account is recognised even after its email changes.
    const again = await googleLogin({
      ...identityOf('sitasharma'),
      email: 'New.Address@company.com',
    });
    assert.equal(again.body.data.user._id, id);
    assert.equal(await UserModel.countDocuments(), 1);
  });

  test('names and addresses the old rules refused are accepted', async () => {
    const { body } = await googleLogin({
      sub: 'google-1',
      email: 'Zoe@company.com',
      name: 'सीता',
    });
    assert.equal(body.data.user.email, 'zoe@company.com');
    assert.equal(body.data.user.name, 'सीता');
    const nameless = await googleLogin({ sub: 'google-2', email: 'abc@x.com' });
    assert.equal(nameless.body.data.user.name, 'abc');
  });

  test('an old account is linked by email and its old sessions end', async () => {
    const id = await oldAccount('sitasharma', { role: 'guide' });
    const oldToken = jwt.sign(
      { id, iat: Math.floor(Date.now() / 1000) - 60 },
      'test-secret',
    );
    const before = await me(oldToken);
    assert.equal(before.status, 200);
    assert.ok(!JSON.stringify(before.body).includes('old-hash'));

    const { body } = await googleLogin({
      ...identityOf('sitasharma'),
      email: 'SitaSharma@gmail.com',
    });
    assert.equal(body.data.user._id, id);
    assert.equal(body.data.user.photo, 'old.jpg');
    assert.equal(body.data.user.role, 'guide');
    assert.equal((await me(oldToken)).status, 401);
    assert.equal((await me(body.token)).status, 200);

    const stored = await UserModel.collection.findOne({});
    assert.equal(stored?.googleId, 'google-sitasharma');
    assert.ok(stored && !('password' in stored));

    // Someone else with that address cannot take over a linked account.
    const other = { ...identityOf('sitasharma'), sub: 'google-other' };
    assert.equal((await googleLogin(other)).status, 409);
  });

  test('only ADMIN_EMAILS decides who starts as admin', async () => {
    const roleAfterLogin = async (username: string) =>
      (await googleLogin(identityOf(username))).body.data.user.role;

    await oldAccount('oldadmin', { role: 'admin' });
    assert.equal(await roleAfterLogin('oldadmin'), 'user');

    await oldAccount('second', { role: 'admin' });
    assert.equal(await roleAfterLogin('second'), 'admin');

    assert.equal(await roleAfterLogin('boss'), 'admin');
    await UserModel.updateOne({ email: 'boss@gmail.com' }, { role: 'user' });
    assert.equal(await roleAfterLogin('boss'), 'admin');

    // An admin chosen later, through the API, stays admin.
    await login('promoted', 'admin');
    assert.equal(await roleAfterLogin('promoted'), 'admin');
  });

  test('unverified, deactivated and failed Google logins are refused', async () => {
    const unverified = { ...identityOf('boss'), email_verified: false };
    assert.equal((await googleLogin(unverified)).status, 401);

    await oldAccount('sitasharma', { active: false });
    const refused = await googleLogin(identityOf('sitasharma'));
    assert.equal(refused.status, 403);
    assert.match(refused.body.message, /deactivated/);
    assert.equal(await UserModel.collection.countDocuments(), 1);

    mock.method(getGoogleClient(), 'getToken', async () => {
      throw new Error('invalid_grant');
    });
    const failed = await call('POST', '/api/v1/users/google', {
      body: { code: 'used-code' },
      headers: visitor('203.0.113.9'),
    });
    assert.equal(failed.status, 401);
    assert.ok(!JSON.stringify(failed.body).includes('invalid_grant'));
  });

  test('failed logins are limited per visitor', async () => {
    const attempt = (ok: boolean, ip: string, secret?: string) =>
      googleLogin(
        { ...identityOf('sitasharma'), email_verified: ok },
        visitor(ip, secret),
      );

    assert.equal((await attempt(true, '203.0.113.2')).status, 200);
    for (let i = 0; i < 3; i += 1) {
      assert.equal((await attempt(false, '203.0.113.2')).status, 401);
    }
    assert.equal((await attempt(true, '203.0.113.2')).status, 429);
    assert.equal((await attempt(true, '203.0.113.3')).status, 200);

    const operator = await call('POST', '/api/v1/users/google', {
      body: { code: { $gt: '' } },
      headers: visitor('203.0.113.4'),
    });
    assert.equal(operator.status, 400);
  });

  test('email signup needs a correct code, then a password', async () => {
    const codes: string[] = [];
    mock.method(otpEmail, 'sendOtpEmail', async (_to: string, code: string) => {
      codes.push(code);
    });
    const headers = visitor('198.51.100.40');
    const email = 'newmail@gmail.com';

    const early = await call('POST', '/api/v1/users/login', {
      body: { email, password: 'password1' },
      headers,
    });
    assert.equal(early.status, 401);

    const signup = await call('POST', '/api/v1/users/signup', {
      body: { name: 'New Mail', email },
      headers,
    });
    assert.equal(signup.status, 200);
    assert.equal(await UserModel.countDocuments(), 0);
    assert.match(codes[0], /^\d{6}$/);

    const wrong = await call('POST', '/api/v1/users/verify-email', {
      body: { email, code: '000000', purpose: 'signup' },
      headers,
    });
    assert.equal(wrong.status, 400);

    const verified = await call('POST', '/api/v1/users/verify-email', {
      body: { email, code: codes[0], purpose: 'signup' },
      headers,
    });
    assert.equal(verified.status, 200);
    assert.equal(typeof verified.body.setupToken, 'string');

    const created = await call('POST', '/api/v1/users/set-password', {
      body: { setupToken: verified.body.setupToken, password: 'password1' },
      headers,
    });
    assert.equal(created.status, 200);
    assert.equal(created.body.data.user.email, email);
    assert.equal(created.body.data.user.name, 'New Mail');
    assert.ok(!JSON.stringify(created.body).includes('password1'));
    assert.equal((await me(created.body.token)).status, 200);

    const again = await call('POST', '/api/v1/users/login', {
      body: { email, password: 'password1' },
      headers,
    });
    assert.equal(again.status, 200);

    const bad = await call('POST', '/api/v1/users/login', {
      body: { email, password: 'wrong-password' },
      headers: visitor('198.51.100.41'),
    });
    assert.equal(bad.status, 401);
  });

  test('an expired or reused email code is refused', async () => {
    const codes: string[] = [];
    mock.method(otpEmail, 'sendOtpEmail', async (_to: string, code: string) => {
      codes.push(code);
    });
    const headers = visitor('198.51.100.42');
    const email = 'expire@gmail.com';
    await call('POST', '/api/v1/users/signup', {
      body: { name: 'Expire', email },
      headers,
    });
    await EmailCodeModel.updateOne(
      { email },
      { expiresAt: new Date(Date.now() - 1000) },
    );
    const expired = await call('POST', '/api/v1/users/verify-email', {
      body: { email, code: codes[0], purpose: 'signup' },
      headers,
    });
    assert.equal(expired.status, 400);

    await EmailCodeModel.deleteMany();
    await call('POST', '/api/v1/users/signup', {
      body: { name: 'Expire', email },
      headers,
    });
    const first = await call('POST', '/api/v1/users/verify-email', {
      body: { email, code: codes[1], purpose: 'signup' },
      headers,
    });
    assert.equal(first.status, 200);
    const reused = await call('POST', '/api/v1/users/verify-email', {
      body: { email, code: codes[1], purpose: 'signup' },
      headers,
    });
    assert.equal(reused.status, 400);
  });

  test('a password can be reset with a new code', async () => {
    const codes: string[] = [];
    mock.method(otpEmail, 'sendOtpEmail', async (_to: string, code: string) => {
      codes.push(code);
    });
    const headers = visitor('198.51.100.43');
    const email = 'resetme@gmail.com';
    await call('POST', '/api/v1/users/signup', {
      body: { name: 'Reset Me', email },
      headers,
    });
    const verified = await call('POST', '/api/v1/users/verify-email', {
      body: { email, code: codes[0], purpose: 'signup' },
      headers,
    });
    await call('POST', '/api/v1/users/set-password', {
      body: { setupToken: verified.body.setupToken, password: 'password1' },
      headers,
    });

    const unknown = await call('POST', '/api/v1/users/forgot-password', {
      body: { email: 'nobody@gmail.com' },
      headers,
    });
    assert.equal(unknown.status, 200);
    assert.equal(codes.length, 1);

    await EmailCodeModel.deleteMany();
    const forgot = await call('POST', '/api/v1/users/forgot-password', {
      body: { email },
      headers,
    });
    assert.equal(forgot.status, 200);
    const checked = await call('POST', '/api/v1/users/verify-email', {
      body: { email, code: codes[1], purpose: 'reset' },
      headers,
    });
    const reset = await call('POST', '/api/v1/users/reset-password', {
      body: { setupToken: checked.body.setupToken, password: 'password2' },
      headers,
    });
    assert.equal(reset.status, 200);
    const old = await call('POST', '/api/v1/users/login', {
      body: { email, password: 'password1' },
      headers: visitor('198.51.100.44'),
    });
    assert.equal(old.status, 401);
    const next = await call('POST', '/api/v1/users/login', {
      body: { email, password: 'password2' },
      headers: visitor('198.51.100.45'),
    });
    assert.equal(next.status, 200);
  });

  test('email login on the admin panel refuses anyone who is not an admin', async () => {
    const codes: string[] = [];
    mock.method(otpEmail, 'sendOtpEmail', async (_to: string, code: string) => {
      codes.push(code);
    });
    const headers = visitor('198.51.100.46');
    const refused = await call('POST', '/api/v1/users/signup', {
      body: { name: 'Visitor', email: 'visitor@gmail.com', app: 'admin' },
      headers,
    });
    assert.equal(refused.status, 403);
    assert.equal(codes.length, 0);
    assert.equal(await UserModel.countDocuments(), 0);

    const boss = await call('POST', '/api/v1/users/signup', {
      body: { name: 'Boss', email: 'boss@gmail.com', app: 'admin' },
      headers,
    });
    assert.equal(boss.status, 200);
    const verified = await call('POST', '/api/v1/users/verify-email', {
      body: {
        email: 'boss@gmail.com',
        code: codes[0],
        purpose: 'signup',
        app: 'admin',
      },
      headers,
    });
    const created = await call('POST', '/api/v1/users/set-password', {
      body: {
        setupToken: verified.body.setupToken,
        password: 'password1',
        app: 'admin',
      },
      headers,
    });
    assert.equal(created.status, 200);
    assert.equal(created.body.data.user.role, 'admin');
  });

  test('updateMe cannot change protected fields', async () => {
    const { token, id } = await login('sitasharma');
    const res = await call('PATCH', '/api/v1/users/updateMe', {
      token,
      body: { name: 'New Name', role: 'admin', email: 'boss@gmail.com' },
    });
    assert.equal(res.body.data.user.name, 'New Name');
    const saved = await UserModel.findById(id);
    assert.equal(saved?.role, 'user');
    assert.equal(saved?.email, 'sitasharma@gmail.com');
  });

  test('tour lists support filters, sorting and field selection', async () => {
    await createTour('Cheap Valley Walk', { price: 1000 });
    await createTour('Pricey Peak Climb', {
      price: 9000,
      difficulty: 'difficult',
    });
    await createTour('Hidden Secret Tour', { price: 5000, secretTour: true });

    const list = async (query: string) =>
      (await call('GET', `/api/v1/tours?${query}`)).body.data.data.map(
        (tour: { name: string }) => tour.name,
      );
    assert.deepEqual(await list('sort=price'), [
      'Cheap Valley Walk',
      'Pricey Peak Climb',
    ]);
    assert.deepEqual(await list('price[gte]=2000'), ['Pricey Peak Climb']);
    assert.deepEqual(await list('difficulty=easy&difficulty=medium'), [
      'Cheap Valley Walk',
    ]);
    assert.deepEqual(await list('limit=1&page=2&sort=price'), [
      'Pricey Peak Climb',
    ]);

    const [tour] = (await call('GET', '/api/v1/tours?fields=name,secretTour'))
      .body.data.data;
    assert.equal(tour.summary, undefined);
    assert.equal(tour.secretTour, undefined);

    const near = await call(
      'GET',
      '/api/v1/tours/tours-within/50/center/28.2,83.9/unit/km',
    );
    assert.equal(near.body.results, 2);
    const bad = await call(
      'GET',
      '/api/v1/tours/tours-within/50/center/28.2/unit/km',
    );
    assert.equal(bad.status, 400);
  });

  test('only admins can manage tours', async () => {
    const user = await login('sitasharma');
    const admin = await login('adminperson', 'admin');
    const tour = await createTour('Cheap Valley Walk');
    const path = `/api/v1/admin/tours/${tour.id}`;

    assert.equal((await call('DELETE', path)).status, 401);
    assert.equal((await call('DELETE', path, user)).status, 403);

    const patched = await call('PATCH', path, {
      token: admin.token,
      body: { name: 'Renamed Valley Walk', priceDiscount: 100 },
    });
    assert.equal(patched.body.data.data.name, 'Renamed Valley Walk');
    assert.equal(patched.body.data.data.slug, 'cheap-valley-walk');
    const tooHigh = { token: admin.token, body: { priceDiscount: 999999 } };
    assert.equal((await call('PATCH', path, tooHigh)).status, 400);

    assert.equal((await call('DELETE', path, admin)).status, 200);
    assert.equal((await call('GET', path, admin)).status, 404);
  });

  test('the admin panel has its own Google return address', async () => {
    const urlFor = (app: string) =>
      call(
        'GET',
        `/api/v1/users/google/url?state=a-random-state-value-123&app=${app}`,
      );
    const { body } = await urlFor('admin');
    assert.equal(
      new URL(body.url).searchParams.get('redirect_uri'),
      'https://admin.example/auth/google/callback',
    );
    assert.equal((await urlFor('https://evil.example')).status, 400);

    await adminLogin(identityOf('boss'));
    const { getToken } = getGoogleClient() as unknown as {
      getToken: { mock: { calls: { arguments: unknown[] }[] } };
    };
    assert.deepEqual(getToken.mock.calls[0].arguments[0], {
      code: 'fake-code',
      redirect_uri: 'https://admin.example/auth/google/callback',
    });
  });

  test('only admins can log in to the admin panel, and others leave no trace', async () => {
    assert.equal((await adminLogin(identityOf('stranger'))).status, 403);
    assert.equal(await UserModel.countDocuments(), 0);

    // An old admin account that was never linked to Google proves nothing.
    await oldAccount('oldadmin', { role: 'admin' });
    assert.equal((await adminLogin(identityOf('oldadmin'))).status, 403);
    const stored = await UserModel.collection.findOne({});
    assert.equal(stored?.role, 'admin');
    assert.equal(stored?.googleId, undefined);

    await login('sitasharma');
    assert.equal((await adminLogin(identityOf('sitasharma'))).status, 403);
    await login('promoted', 'admin');
    assert.equal((await adminLogin(identityOf('promoted'))).status, 200);
    const impostor = { ...identityOf('promoted'), sub: 'google-other' };
    assert.equal((await adminLogin(impostor)).status, 403);

    const boss = await adminLogin(identityOf('boss'));
    assert.equal(boss.body.data.user.role, 'admin');
    await UserModel.updateOne({ email: 'boss@gmail.com' }, { active: false });
    assert.equal((await adminLogin(identityOf('boss'))).status, 403);
  });

  test('the Google picture is saved and refreshed at every login', async () => {
    const photoAfter = async (picture?: string) =>
      (await googleLogin({ ...identityOf('sitasharma'), picture })).body.data
        .user.photo;
    const google = 'https://lh3.googleusercontent.com/a';

    assert.equal(await photoAfter(), 'default.jpg');
    assert.equal(await photoAfter(`${google}/one=s96-c`), `${google}/one=s256-c`);
    assert.equal(await photoAfter(`${google}/two`), `${google}/two`);
    assert.equal(await photoAfter(), `${google}/two`);
    assert.equal(await photoAfter('javascript:alert(1)'), `${google}/two`);

    await oldAccount('ramsharma');
    const linked = await googleLogin({
      ...identityOf('ramsharma'),
      picture: `${google}/ram=s96-c`,
    });
    assert.equal(linked.body.data.user.photo, `${google}/ram=s256-c`);
  });

  test('every admin route refuses visitors and ordinary users', async () => {
    const user = await login('sitasharma');
    for (const [method, path] of [
      ['GET', 'overview'],
      ['GET', 'tours'],
      ['POST', 'tours'],
      ['GET', `tours/${user.id}`],
      ['POST', 'photos'],
      ['GET', 'users'],
      ['PATCH', `users/${user.id}`],
    ]) {
      const url = `/api/v1/admin/${path}`;
      assert.equal((await call(method, url)).status, 401, path);
      assert.equal((await call(method, url, user)).status, 403, path);
    }
    const admin = await login('boss');
    const old = await call('POST', '/api/v1/tours', admin);
    assert.equal(old.status, 404);
  });

  test('a tour can be created, and bad places or photos are refused', async () => {
    const { token } = await login('boss');
    const body = {
      name: 'सगरमाथा आधार शिविर',
      duration: 5,
      maxGroupSize: 10,
      difficulty: 'easy',
      price: 5000,
      summary: 'A nice trek',
      imageCover: 'https://x.public.blob.vercel-storage.com/tours/a.jpeg',
      startLocation: { coordinates: [83.9, 28.2], address: 'Pokhara' },
    };
    const create = (changes = {}) =>
      call('POST', '/api/v1/admin/tours', {
        token,
        body: { ...body, ...changes },
      });

    for (const bad of [
      { startLocation: undefined },
      { startLocation: { coordinates: [283, 28] } },
      { imageCover: '../../secret.jpg' },
      { images: ['javascript:alert(1)'] },
    ]) {
      assert.equal((await create(bad)).status, 400, JSON.stringify(bad));
    }
    const created = await create();
    assert.equal(created.status, 201);
    assert.ok(created.body.data.data.slug);
    assert.equal((await create()).status, 400);
  });

  test('hidden tours are for admins, and for people who booked them', async () => {
    const admin = await login('boss');
    const user = await login('sitasharma');
    const tour = await createTour('Cheap Valley Walk');
    await createTour('Pricey Peak Climb');
    await BookingModel.create({ tour: tour.id, user: user.id, price: 1 });

    const path = `/api/v1/admin/tours/${tour.id}`;
    await call('PATCH', path, {
      token: admin.token,
      body: { secretTour: true },
    });

    const open = await call('GET', '/api/v1/tours');
    assert.deepEqual([open.body.results, open.body.total], [1, 1]);
    assert.equal((await call('GET', `/api/v1/tours/${tour.id}`)).status, 404);

    const all = await call('GET', '/api/v1/admin/tours?limit=1', admin);
    assert.deepEqual([all.body.results, all.body.total], [1, 2]);
    const hidden = '/api/v1/admin/tours?secretTour=true&search=VALLEY';
    assert.equal((await call('GET', hidden, admin)).body.total, 1);
    const noRegex = '/api/v1/admin/tours?search=.*';
    assert.equal((await call('GET', noRegex, admin)).body.total, 0);

    const mine = await call('GET', '/api/v1/bookings/my-tours', user);
    assert.equal(mine.body.data.data[0].secretTour, true);
    const bookings = await call('GET', '/api/v1/bookings', admin);
    assert.equal(bookings.body.data.data[0].tour.name, 'Cheap Valley Walk');

    const shown = { token: admin.token, body: { secretTour: false } };
    assert.equal((await call('PATCH', path, shown)).status, 200);
    assert.equal((await call('GET', `/api/v1/tours/${tour.id}`)).status, 200);
  });

  test('a tour with bookings cannot be deleted', async () => {
    const admin = await login('boss');
    const tour = await createTour('Cheap Valley Walk', { secretTour: true });
    const booking = await BookingModel.create({
      tour: tour.id,
      user: admin.id,
      price: 1,
    });
    await ReviewModel.create({
      tour: tour.id,
      user: admin.id,
      review: 'Nice',
      rating: 4,
    });
    const reviews = await call('GET', '/api/v1/reviews', admin);
    assert.equal(reviews.body.data.data[0].tour.name, 'Cheap Valley Walk');

    const path = `/api/v1/admin/tours/${tour.id}`;
    assert.equal((await call('DELETE', path, admin)).status, 409);
    await call('DELETE', `/api/v1/bookings/${booking.id}`, admin);
    assert.equal((await call('DELETE', path, admin)).status, 200);
    assert.equal(await ReviewModel.countDocuments(), 0);
  });

  test('admins manage users but cannot lock themselves out', async () => {
    const admin = await login('boss');
    const user = await login('sitasharma');
    const change = (id: string, body: object) =>
      call('PATCH', `/api/v1/admin/users/${id}`, { token: admin.token, body });

    assert.equal((await change(admin.id, { role: 'user' })).status, 400);
    assert.equal((await change(admin.id, { active: false })).status, 400);
    assert.equal((await change(admin.id, { role: 'admin' })).status, 200);

    const guide = await change(user.id, { role: 'guide', email: 'x@y.com' });
    assert.equal(guide.body.data.data.role, 'guide');
    assert.equal(guide.body.data.data.email, 'sitasharma@gmail.com');
    assert.equal((await change(user.id, { role: 'king' })).status, 400);

    const off = await change(user.id, { active: false });
    assert.equal(off.body.data.data.active, false);
    assert.equal((await me(user.token)).status, 401);

    const list = async (query: string) =>
      (await call('GET', `/api/v1/admin/users?${query}`, admin)).body;
    assert.equal((await list('')).total, 2);
    const inactive = await list('active=false&search=sita');
    assert.equal(inactive.data.data[0].active, false);
    assert.ok(!JSON.stringify(inactive).includes('google-'));
    assert.equal((await list('active=true')).total, 1);

    await change(user.id, { active: true });
    assert.equal((await me(user.token)).status, 200);
  });

  test('a deleted booking does not come back with the same payment', async () => {
    const admin = await login('boss');
    const payer = await login('sitasharma');
    const tour = await createTour('Cheap Valley Walk');
    const session = paidSession('cs_test_gone', tour.id, payer.id);
    mock.method(getStripe().checkout.sessions, 'retrieve', async () => session);
    await recordPaidSession(session);

    const booking = await BookingModel.findOne();
    const path = `/api/v1/bookings/${booking?.id}`;
    assert.equal((await call('DELETE', path, admin)).status, 200);
    assert.equal((await call('DELETE', path, admin)).status, 404);

    const reopened = await call('POST', '/api/v1/bookings/confirm', {
      token: payer.token,
      body: { sessionId: 'cs_test_gone' },
    });
    assert.equal(reopened.status, 410);
    assert.equal(await recordPaidSession(session), false);
    assert.equal(await BookingModel.countDocuments(), 0);
  });

  test('the overview adds up paid bookings by month', async () => {
    const admin = await login('boss');
    const tour = await createTour('Cheap Valley Walk', { secretTour: true });
    const book = (price: number, extra = {}) =>
      BookingModel.create({ tour: tour.id, user: admin.id, price, ...extra });
    await book(1000);
    await book(500, { paid: false });
    await book(300, { createdAt: new Date('2020-01-01') });

    const { data } = (await call('GET', '/api/v1/admin/overview', admin)).body
      .data;
    assert.deepEqual(data.totals, {
      tours: 1,
      hiddenTours: 1,
      users: 1,
      reviews: 0,
      bookings: 3,
      revenue: 1300,
    });
    assert.equal(data.revenueByMonth.length, 12);
    assert.equal(data.revenueByMonth[11].revenue, 1000);
    assert.equal(data.revenueByMonth[0].revenue, 0);
    assert.equal(data.topTours[0].name, 'Cheap Valley Walk');
    assert.equal(data.topTours[0].bookings, 3);
    assert.equal(data.latestBookings.length, 3);
  });

  test('tour photos are resized and sent to Vercel Blob', async () => {
    const { token } = await login('boss');
    const uploads: { path: string; auth?: string; body: Buffer }[] = [];
    const blob = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk);
      const path = new URL(req.url ?? '', 'http://x').searchParams.get(
        'pathname',
      );
      uploads.push({
        path: path ?? '',
        auth: req.headers.authorization,
        body: Buffer.concat(chunks),
      });
      const url = `https://teststore.public.blob.vercel-storage.com/${path}`;
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({ url, downloadUrl: url, pathname: path, etag: 'x' }),
      );
    }).listen(0);
    process.env.VERCEL_BLOB_API_URL = `http://127.0.0.1:${(blob.address() as AddressInfo).port}`;

    const upload = (content: Buffer, type: string) => {
      const form = new FormData();
      form.append('photo', new Blob([new Uint8Array(content)], { type }), 'x');
      return call('POST', '/api/v1/admin/photos', { token, body: form });
    };
    try {
      const png = await sharp({
        create: { width: 60, height: 40, channels: 3, background: 'red' },
      })
        .png()
        .toBuffer();
      const { status, body } = await upload(png, 'image/png');
      assert.equal(status, 201);
      assert.match(
        body.data.data.photo,
        /^https:\/\/teststore\.public\.blob\.vercel-storage\.com\/tours\/tour-/,
      );
      const { width, height, format } = await sharp(uploads[0].body).metadata();
      assert.deepEqual([width, height, format], [2000, 1333, 'jpeg']);
      assert.match(uploads[0].auth ?? '', /^Bearer vercel_blob_rw_/);

      const fake = await upload(Buffer.from('not an image'), 'image/png');
      assert.equal(fake.status, 400);
      const text = await upload(Buffer.from('hello'), 'text/plain');
      assert.equal(text.status, 400);
      const nothing = await call('POST', '/api/v1/admin/photos', { token });
      assert.equal(nothing.status, 400);
      assert.equal(uploads.length, 1);
    } finally {
      delete process.env.VERCEL_BLOB_API_URL;
      blob.close();
    }
  });

  test('public tours expose only name, photo and role of guides', async () => {
    const guide = await login('guideperson', 'guide');
    await createTour('Cheap Valley Walk', { guides: [guide.id] });
    const { body } = await call('GET', '/api/v1/tours/slug/cheap-valley-walk');
    assert.deepEqual(Object.keys(body.data.data.guides[0]).sort(), [
      '_id',
      'name',
      'photo',
      'role',
    ]);
  });

  test('reviews need a booking, use the logged-in user and update ratings', async () => {
    const author = await login('sitasharma');
    const other = await login('ramsharma');
    const tour = await createTour('Cheap Valley Walk');
    const body = { tour: tour.id, review: 'Lovely', rating: 3, user: other.id };
    const submit = () =>
      call('POST', '/api/v1/reviews/submitReview', {
        token: author.token,
        body,
      });
    const ratings = async () => {
      const found = await TourModel.findById(tour.id);
      return [found?.ratingsQuantity, found?.ratingsAverage];
    };

    assert.equal((await submit()).status, 403);
    await BookingModel.create({ tour: tour.id, user: author.id, price: 1 });
    const created = await submit();
    assert.equal(created.status, 201);
    assert.equal(created.body.data.data.user, author.id);
    assert.equal((await submit()).status, 400);
    assert.deepEqual(await ratings(), [1, 3]);

    const path = `/api/v1/reviews/${created.body.data.data._id}`;
    const edit = { rating: 5 };
    const denied = await call('PATCH', path, {
      token: other.token,
      body: edit,
    });
    assert.equal(denied.status, 403);
    await call('PATCH', path, { token: author.token, body: edit });
    assert.deepEqual(await ratings(), [1, 5]);
    await call('DELETE', path, author);
    assert.deepEqual(await ratings(), [0, 4.5]);
  });

  test('an admin hide keeps the review for its author only', async () => {
    const author = await login('sitasharma');
    const other = await login('ramsharma');
    const admin = await login('adminperson', 'admin');
    const tour = await createTour('Hidden Review Walk');
    await BookingModel.create({ tour: tour.id, user: author.id, price: 1 });
    const created = await call('POST', '/api/v1/reviews/submitReview', {
      token: author.token,
      body: { tour: tour.id, review: 'Keep this', rating: 4 },
    });
    assert.equal(created.status, 201);

    const hidden = await call(
      'DELETE',
      `/api/v1/reviews/${created.body.data.data._id}`,
      { token: admin.token },
    );
    assert.equal(hidden.status, 200);

    const publicTour = await call(
      'GET',
      '/api/v1/tours/slug/hidden-review-walk',
    );
    assert.equal(publicTour.body.data.data.reviews.length, 0);
    assert.equal(publicTour.body.data.data.ratingsQuantity, 0);
    assert.equal(publicTour.body.data.data.ratingsAverage, 4.5);

    const otherTour = await call(
      'GET',
      '/api/v1/tours/slug/hidden-review-walk',
      { token: other.token },
    );
    assert.equal(otherTour.body.data.data.reviews.length, 0);

    const authorTour = await call(
      'GET',
      '/api/v1/tours/slug/hidden-review-walk',
      { token: author.token },
    );
    assert.equal(authorTour.body.data.data.reviews.length, 1);
    assert.equal(authorTour.body.data.data.reviews[0].review, 'Keep this');
    assert.equal(authorTour.body.data.data.reviews[0].hidden, true);

    const again = await call('POST', '/api/v1/reviews/submitReview', {
      token: author.token,
      body: { tour: tour.id, review: 'Another', rating: 5 },
    });
    assert.equal(again.status, 400);
  });

  test('checkout sends Stripe the tour, price and return address', async () => {
    const user = await login('sitasharma');
    const tour = await createTour('Cheap Valley Walk');
    const create = mock.method(
      getStripe().checkout.sessions,
      'create',
      async () => ({ id: 'cs_test_1', url: 'https://checkout.stripe.com/x' }),
    );

    const { body } = await call(
      'GET',
      `/api/v1/bookings/checkout-session/${tour.id}`,
      user,
    );
    assert.equal(body.session.url, 'https://checkout.stripe.com/x');

    const [params] = create.mock.calls[0].arguments as unknown as [
      Stripe.Checkout.SessionCreateParams,
    ];
    assert.equal(params.line_items?.[0].price_data?.unit_amount, 500000);
    assert.deepEqual(params.metadata, { tourId: tour.id, userId: user.id });
    assert.equal(
      params.success_url,
      'https://site.example/booking/success?session_id={CHECKOUT_SESSION_ID}',
    );
  });

  test('a booking is only recorded for the payer of a paid session', async () => {
    const payer = await login('sitasharma');
    const other = await login('ramsharma');
    const tour = await createTour('Cheap Valley Walk');
    let session = paidSession('cs_test_1', tour.id, payer.id);
    mock.method(getStripe().checkout.sessions, 'retrieve', async () => session);
    const confirm = (token: string) =>
      call('POST', '/api/v1/bookings/confirm', {
        token,
        body: { sessionId: 'cs_test_1' },
      });

    session = { ...session, payment_status: 'unpaid' };
    assert.equal((await confirm(payer.token)).status, 402);
    session = { ...session, payment_status: 'paid' };
    assert.equal((await confirm(other.token)).status, 403);
    assert.equal(await BookingModel.countDocuments(), 0);

    assert.equal((await confirm(payer.token)).status, 200);
    assert.equal((await confirm(payer.token)).status, 200);
    const bookings = await BookingModel.find();
    assert.equal(bookings.length, 1);
    assert.equal(bookings[0].price, 5000);

    const mine = await call('GET', '/api/v1/bookings/my-tours', payer);
    assert.equal(mine.body.results, 1);
  });

  test('the same payment arriving many times at once makes one booking', async () => {
    const user = await login('sitasharma');
    const tour = await createTour('Cheap Valley Walk');
    const session = paidSession('cs_test_race', tour.id, user.id);
    const results = await Promise.all(
      Array.from({ length: 20 }, () => recordPaidSession(session)),
    );
    assert.ok(results.every(Boolean));
    assert.equal(await BookingModel.countDocuments(), 1);
  });

  test('the webhook needs a valid Stripe signature', async () => {
    const user = await login('sitasharma');
    const tour = await createTour('Cheap Valley Walk');
    const payload = JSON.stringify({
      id: 'evt_1',
      object: 'event',
      type: 'checkout.session.completed',
      data: { object: paidSession('cs_test_hook', tour.id, user.id) },
    });
    const send = (signature: string) =>
      call('POST', '/api/v1/bookings/webhook', {
        body: payload,
        headers: { 'stripe-signature': signature },
      });

    assert.equal((await send('t=1,v1=bad')).status, 400);
    assert.equal(await BookingModel.countDocuments(), 0);

    const signature = getStripe().webhooks.generateTestHeaderString({
      payload,
      secret: 'whsec_fake',
    });
    assert.equal((await send(signature)).status, 200);
    assert.equal(await BookingModel.countDocuments(), 1);
  });

  test('recommendations fall back to popular tours, then use bookings', async () => {
    const user = await login('sitasharma');
    const booked = await createTour('Mountain Trek Alpha');
    await createTour('Mountain Trek Bravo');

    const fresh = await call('GET', '/api/v1/recommendations', user);
    assert.equal(fresh.body.data.contentBased[0].reason, 'Popular tour');

    await BookingModel.create({ tour: booked.id, user: user.id, price: 1 });
    const { body } = await call('GET', '/api/v1/recommendations/page', user);
    assert.deepEqual(
      body.data.contentBased.map(
        (r: { tour: { name: string } }) => r.tour.name,
      ),
      ['Mountain Trek Bravo'],
    );
    assert.equal(body.data.bookingHistory.length, 1);
  });

  test('errors are JSON with a clear message', async () => {
    assert.equal((await call('GET', '/api/v1/nope')).status, 404);
    assert.equal((await call('GET', '/api/v1/tours/not-an-id')).status, 400);
    const malformed = await call('POST', '/api/v1/users/google', { body: '{' });
    assert.equal(malformed.status, 400);
  });
});
