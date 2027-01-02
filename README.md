# TravelEase

A tour booking website: browse tours, book and pay with Stripe, write reviews,
and get recommendations based on past trips.

| Folder      | What it is                                                    |
| ----------- | ------------------------------------------------------------- |
| `frontend/` | The website: Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| `admin/`    | The admin panel: Next.js 16, React 19, TypeScript, shadcn/ui  |
| `backend/`  | The API: Express 5, TypeScript, MongoDB with Mongoose, Zod    |

```
Visitors ──> frontend (port 3000) ──┐
                                    ├──> backend (port 4000) ──> MongoDB, Google, Stripe
Admins ────> admin (port 3001) ─────┘
```

The browser only talks to the website or the admin panel. Each keeps its own login
token in an httpOnly cookie and forwards requests from `/api/backend/...` to the API
at `/api/v1/...`.

## Run it locally

You need Node.js 22 or newer and a MongoDB database.

```bash
# Terminal 1: the API
cd backend
npm install
cp .env.example .env          # skip if .env exists, then fill in the values
npm run dev

# Terminal 2: the website
cd frontend
npm install
cp .env.example .env.local    # skip if .env.local exists, then fill in the values
npm run dev

# Terminal 3: the admin panel
cd admin
npm install
cp .env.example .env.local    # skip if .env.local exists, then fill in the values
npm run dev
```

Open http://localhost:3000 for the website and http://localhost:3001 for the admin
panel. `PROXY_SHARED_SECRET` must be the same in all three files.

### Sample data

From `backend/`, against the database in `backend/.env`:

```bash
npm run seed:import            # adds sample tours, users, reviews and bookings
npm run seed:delete -- --yes   # deletes EVERYTHING in that database
```

The sample accounts are only examples: their email addresses are made up, so nobody
can log in to them.

### Google login

People can log in with Google, or with an email address and a password. A Google
account is created at the first login, or found by its email address if it already
exists.

1. In [Google Cloud](https://console.cloud.google.com/auth/clients), create an OAuth
   client of type **Web application**.
2. Under **Authorized redirect URIs**, add `<address>/auth/google/callback` for every
   address of the website and the admin panel, for example
   `http://localhost:3000/auth/google/callback` and
   `http://localhost:3001/auth/google/callback`.
3. Put the client's ID and secret in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
   in `backend/.env`. The website and the admin panel do not need them.

`FRONTEND_URL` and `ADMIN_URL` must be the addresses people use to open the website
and the admin panel, because Google sends them back there.

The profile picture is the one from the Google account. It is refreshed at every
login. An email account uses the default picture until that person later logs in
with Google.

### Email login

A new email account is not created until the person enters the 6-digit code sent
to that address. After that they choose a password, and later logins use the email
and password. Forgot password sends a new code.

Put `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `backend/.env`. The from address
must belong to a domain that is verified in Resend. The website and the admin
panel do not need these values.

The admin panel accepts email login only for an admin account, or for an address
in `ADMIN_EMAILS`.

### Admin panel

Only admins can log in to it. Put your own Google address in `ADMIN_EMAILS` in
`backend/.env` to become admin at your next login. You can make other people admin
on the Users page.

To take admin rights away, change the role on the Users page. If the address is in
`ADMIN_EMAILS`, remove it there too, or the person becomes admin again at their next
login.

- A tour with bookings cannot be deleted. Hide it instead: it leaves the website,
  but customers keep it under My bookings.
- Deleting a booking does not refund the customer. Do that in Stripe.
- Tour photos are saved in `backend/public/img/tours`, or in Vercel Blob when
  `BLOB_READ_WRITE_TOKEN` is set.

### Payments

Set `STRIPE_SECRET_KEY` to a Stripe **test** key. To receive webhooks locally:

```bash
stripe listen --forward-to localhost:4000/api/v1/bookings/webhook
```

Copy the `whsec_...` value it prints into `STRIPE_WEBHOOK_SECRET`. A booking is
only saved after Stripe confirms the payment, both when the customer returns to
the website and through the webhook.

## Checks

| Command             | `backend/`     | `frontend/` | `admin/` |
| ------------------- | -------------- | ----------- | -------- |
| `npm run typecheck` | yes            | yes         | yes      |
| `npm run build`     | yes            | yes         | yes      |
| `npm run lint`      | -              | yes         | yes      |
| `npm test`          | yes, see below | -           | -        |

Most backend tests need a MongoDB database they may erase, and are skipped without
one:

```bash
TEST_DATABASE=mongodb://127.0.0.1:27017/travelease_test npm test
```

## Deploy to Vercel

Create three Vercel projects from this repository:

1. **API:** root directory `backend`. Add the variables from
   `backend/.env.example`, with `FRONTEND_URL` and `ADMIN_URL` set to the addresses
   of the website and the admin panel. Leave out `NODE_ENV`: Vercel sets it, and
   adding it can break the build.
2. **Tour photos:** in the API project, open **Storage** and create a **public** Blob
   store with a read-write token. Vercel then adds `BLOB_READ_WRITE_TOKEN` itself.
   Without it, uploading photos does not work, because Vercel's disk is read-only.
3. **Website:** root directory `frontend`. Add the variables from
   `frontend/.env.example`, with `BACKEND_API_URL` set to
   `https://<your-api>/api/v1`. Redeploy after changing it.
4. **Admin panel:** root directory `admin`. Add the variables from
   `admin/.env.example`, with the same values as for the website.
5. **Google:** add the redirect URIs of both addresses, see
   [Google login](#google-login).
6. **Email codes:** add `RESEND_API_KEY` and `RESEND_FROM_EMAIL` to the API
   project, then redeploy it.
7. **Stripe:** add a webhook for `https://<your-api>/api/v1/bookings/webhook`
   with the events `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`. Put its signing secret in the
   API's `STRIPE_WEBHOOK_SECRET`.

## How recommendations work

The code is in `backend/src/services/recommendation.service.ts`. It compares sets
with the **Jaccard index**: the size of the overlap divided by the size of the
union, from 0 (nothing in common) to 1 (identical).

```
J(A, B) = |A ∩ B| / |A ∪ B|
```

**Similar tours (content-based).** Each tour becomes a set of features. The
features of the tours you booked are combined and compared with every other tour.

| Feature    | Values                                                       |
| ---------- | ------------------------------------------------------------ |
| Difficulty | easy, medium, difficult                                      |
| Duration   | short (up to 3 days), medium (4 to 7), long (over 7)         |
| Group size | small (up to 10), medium (11 to 20), large (over 20)         |
| Price      | budget (under 1000), moderate (1000 to 2999), luxury (3000+) |
| Rating     | excellent (4.5+), good (4.0+), average (under 4.0)           |
| Location   | start location, and known regions such as Pokhara            |
| Type       | words in the name and summary, such as trek or heritage      |

**Similar travelers (collaborative).** Your booked tours are compared with those
of other users. Up to 3 users with a similarity of at least 0.1 are chosen, and
each suggests up to 2 tours you have not booked.

**New users** have no bookings to compare, so they see the highest-rated tours.

## Author

Sudeep Gautam
