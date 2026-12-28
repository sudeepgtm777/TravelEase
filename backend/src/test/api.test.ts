import { TEST_DATABASE } from './setup';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import mongoose from 'mongoose';
import type Stripe from 'stripe';
import { createApp } from '../app/createApp';
import { connectDB } from '../config/db';
import { BookingModel } from '../models/booking.model';
import { ReviewModel } from '../models/review.model';
import { TourModel } from '../models/tour.model';
import { UserModel } from '../models/user.model';
import { recordPaidSession } from '../services/booking.service';
import { getStripe } from '../services/stripe.service';

const skip = TEST_DATABASE ? false : 'set TEST_DATABASE to run these';

describe('API', { skip }, () => {
  let server: Server;
  let base: string;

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

  const signup = async (username: string, role = 'user') => {
    const email = `${username}@gmail.com`;
    const { status, body } = await call('POST', '/api/v1/users/signup', {
      body: {
        name: 'Test Person',
        email,
        password: 'password1',
        passwordConfirm: 'password1',
        role: 'admin',
      },
    });
    assert.equal(status, 201);
    assert.equal(body.data.user.role, 'user', 'signup must not accept a role');
    if (role !== 'user') await UserModel.updateOne({ email }, { role });
    return {
      token: body.token as string,
      id: body.data.user._id as string,
      email,
    };
  };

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

  test('signup validates input and hides private fields', async () => {
    const { token } = await signup('sitasharma');
    const me = await call('GET', '/api/v1/users/me', { token });
    assert.deepEqual(Object.keys(me.body.data.data).sort(), [
      '_id',
      'email',
      'name',
      'photo',
      'role',
    ]);

    const attempt = (body: object) =>
      call('POST', '/api/v1/users/signup', {
        body: {
          name: 'Test Person',
          email: 'ramsharma@gmail.com',
          password: 'password1',
          passwordConfirm: 'password1',
          ...body,
        },
      });
    assert.match(
      (await attempt({ passwordConfirm: 'other' })).body.message,
      /not the same/,
    );
    assert.match((await attempt({ name: 'Single' })).body.message, /full name/);
    assert.match(
      (await attempt({ email: 'someone@company.com' })).body.message,
      /valid Email/,
    );
    assert.match(
      (await attempt({ email: 'sitasharma@gmail.com' })).body.message,
      /Duplicate/,
    );
  });

  test('login rejects operators and limits attempts per visitor', async () => {
    const { email } = await signup('sitasharma');
    const login = (body: object, ip: string, secret = 'proxy-secret') =>
      call('POST', '/api/v1/users/login', {
        body,
        headers: {
          'x-travelease-client-ip': ip,
          'x-travelease-proxy-secret': secret,
        },
      });

    const good = { email: 'SitaSharma@gmail.com', password: 'password1' };
    assert.equal((await login(good, '203.0.113.1')).status, 200);
    assert.equal(
      (await login({ email: { $gt: '' }, password: 'x' }, '203.0.113.1'))
        .status,
      400,
    );

    const bad = { email, password: 'wrong-password' };
    for (let i = 0; i < 3; i += 1) {
      assert.equal((await login(bad, '203.0.113.2')).status, 401);
    }
    assert.equal((await login(bad, '203.0.113.2')).status, 429);
    assert.equal((await login(good, '203.0.113.3')).status, 200);

    // Without the right secret the forwarded address is ignored.
    for (let i = 0; i < 3; i += 1) {
      await login(bad, `203.0.113.${50 + i}`, 'wrong');
    }
    assert.equal((await login(bad, '203.0.113.99', 'wrong')).status, 429);
  });

  test('changing or resetting a password ends older sessions', async () => {
    const { token, email } = await signup('sitasharma');
    await UserModel.updateOne({ email }, { $set: { photo: 'a.jpg' } });

    // Tokens carry whole seconds and the change is backdated by one second.
    await new Promise((resolve) => setTimeout(resolve, 2100));
    const changed = await call('PATCH', '/api/v1/users/updatePassword', {
      token,
      body: {
        passwordCurrent: 'password1',
        password: 'password2',
        passwordConfirm: 'password2',
      },
    });
    assert.equal(changed.status, 200);
    assert.equal(
      (await call('GET', '/api/v1/users/me', { token })).status,
      401,
    );
    const fresh = { token: changed.body.token };
    assert.equal((await call('GET', '/api/v1/users/me', fresh)).status, 200);

    const user = await UserModel.findOne({ email });
    assert.ok(user);
    const reset = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });
    const body = { password: 'password3', passwordConfirm: 'password3' };
    const path = `/api/v1/users/resetPassword/${reset}`;
    assert.equal((await call('PATCH', path, { body })).status, 200);
    assert.equal((await call('PATCH', path, { body })).status, 400);
  });

  test('updateMe cannot change protected fields', async () => {
    const { token, id } = await signup('sitasharma');
    const res = await call('PATCH', '/api/v1/users/updateMe', {
      token,
      body: { name: 'New Name', role: 'admin' },
    });
    assert.equal(res.body.data.user.name, 'New Name');
    assert.equal((await UserModel.findById(id))?.role, 'user');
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
    const user = await signup('sitasharma');
    const admin = await signup('adminperson', 'admin');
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
    const guide = await signup('guideperson', 'guide');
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
    const author = await signup('sitasharma');
    const other = await signup('ramsharma');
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
    const user = await signup('sitasharma');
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
    const payer = await signup('sitasharma');
    const other = await signup('ramsharma');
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
    const user = await signup('sitasharma');
    const tour = await createTour('Cheap Valley Walk');
    const session = paidSession('cs_test_race', tour.id, user.id);
    const results = await Promise.all(
      Array.from({ length: 20 }, () => recordPaidSession(session)),
    );
    assert.ok(results.every(Boolean));
    assert.equal(await BookingModel.countDocuments(), 1);
  });

  test('the webhook needs a valid Stripe signature', async () => {
    const user = await signup('sitasharma');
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
    const user = await signup('sitasharma');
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
    const malformed = await call('POST', '/api/v1/users/login', { body: '{' });
    assert.equal(malformed.status, 400);
  });
});
