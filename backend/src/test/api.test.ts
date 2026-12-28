import { TEST_DATABASE } from './setup';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import type { TokenPayload } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import type Stripe from 'stripe';
import { createApp } from '../app/createApp';
import { connectDB } from '../config/db';
import { BookingModel } from '../models/booking.model';
import { ReviewModel } from '../models/review.model';
import { TourModel } from '../models/tour.model';
import { UserModel, type UserRole } from '../models/user.model';
import { recordPaidSession } from '../services/booking.service';
import { getGoogleClient } from '../services/google.service';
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
  ) => {
    fakeGoogle(identity);
    return call('POST', '/api/v1/users/google', {
      body: { code: 'fake-code' },
      headers,
    });
  };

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
    for (const model of [UserModel, TourModel, ReviewModel, BookingModel]) {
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

  test('password routes are gone', async () => {
    for (const path of ['signup', 'login', 'forgotPassword']) {
      const { status } = await call('POST', `/api/v1/users/${path}`, {
        body: { email: 'sitasharma@gmail.com', password: 'password1' },
      });
      assert.ok([401, 404].includes(status), `${path} answered ${status}`);
    }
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
    const path = `/api/v1/tours/${tour.id}`;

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
    assert.equal((await call('GET', path)).status, 404);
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
