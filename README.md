# StagePass: Event Ticket Booking System

A full-stack event ticket booking system built test-first for the Incubyte TDD kata.
Users browse and search upcoming concerts, conferences, sports and theatre events, book
tickets and cancel their bookings. Admins create, update and delete events and add seats.

- **Backend:** Node.js, TypeScript, Express 5, Prisma and PostgreSQL, with a JWT-secured REST API
- **Frontend:** React 19, TypeScript, Tailwind CSS 4 and Vite, as a single-page app
- **Testing:** Vitest and Supertest against a real PostgreSQL test database, plus React Testing Library
- **Delivery:** GitHub Actions CI, backend on Render, frontend on Vercel, database on Neon

## Live demo

| | URL |
| --- | --- |
| App | https://event-ticket-booking-system-gules.vercel.app |
| API | https://event-ticket-booking-system-c9j8.onrender.com/api/health |

The API runs on Render's free tier, so the first request after a period of inactivity can
take around 30 seconds while the server wakes up.

Demo accounts are listed on the login page and can be used with one click:

| Role | Email | Password |
| --- | --- | --- |
| User | `user@stagepass.dev` | `User123!` |
| Admin | `admin@stagepass.dev` | `Admin123!` |

## Screenshots

**Sign in, with one-click demo accounts**

![Login page](docs/screenshots/login.png)

**Upcoming events, with search and filters**

![Events dashboard](docs/screenshots/dashboard.png)

**Booking tickets**

![Booking dialog](docs/screenshots/booking-dialog.png)

**My Bookings, with cancellation**

![My Bookings](docs/screenshots/my-bookings.png)

**Admin event management**

![Admin console](docs/screenshots/admin.png)

## Features

**For every signed-in user**

- Register and log in. The JWT is stored client-side and the session ends automatically when the token expires.
- Browse upcoming events, soonest first.
- Search by name and venue, and filter by category, date range and price range.
- Book tickets from a dialog with a ticket stepper and a live total. The **Book** button is
  disabled when an event is sold out or has already started.
- View your bookings on **My Bookings**, with status labels (Confirmed, Past, Cancelled).
  Bookings that can still be cancelled show a **Cancel** button.

**For admins**

- Create, edit and delete events (deleting asks for confirmation first).
- Add seats to any event.
- See past events alongside upcoming ones.

## Business rules and where they are enforced

| Rule from the brief | Enforced in | Tested in |
| --- | --- | --- |
| Event codes are unique, on create and on update | `EventService`, plus a database unique constraint as a backstop (409) | `events.test.ts` |
| Tickets must be a whole number ≥ 1 and ≤ seats available, and seats stay unchanged on failure | Zod schema, `BookingService` and a conditional update in `PrismaBookingRepository` | `bookings.test.ts` |
| Events in the past cannot be booked | `PrismaBookingRepository.bookTicketsAtomically` | `bookings.test.ts` |
| A booking stores user, event, tickets, total price (price at booking × tickets), booked-at time and status | `Booking` model in `schema.prisma` | `bookings.test.ts` |
| Only the booking's owner can cancel, only before the event starts, and never twice. Cancelling returns the seats | `PrismaBookingRepository.cancelBookingAtomically` | `bookings.test.ts` |
| Admin-only event management | `requireRole('ADMIN')` middleware | `events.test.ts` |

**Overselling under concurrency.** Booking runs inside a transaction. Seats are decremented
with a single conditional `UPDATE ... WHERE seats_available >= tickets AND date_time > now()`.
PostgreSQL row locking means two simultaneous requests can never sell the same seat. A test
fires concurrent bookings at an event with limited seats to prove it.

## Architecture

The backend is layered, and every dependency points inwards through an interface:

```
HTTP request
  → routes/         URL → handler wiring, auth and validation middleware per route
  → middlewares/    JWT authentication, role checks, Zod body validation, error mapping
  → controllers/    translate HTTP ↔ service calls (no business logic)
  → services/       business rules (AuthService, EventService, BookingService)
  → interfaces/     repository, password-hasher and token-service contracts
  → repositories/   Prisma implementations of those contracts
  → PostgreSQL
```

- **Dependency inversion.** Services depend on `IEventRepository`, `IBookingRepository`,
  `IPasswordHasher` and `ITokenService`, never on Prisma, bcrypt or jsonwebtoken directly.
  `app.ts` is the single composition root that wires the concrete classes together.
- **Errors.** Services throw typed errors (`BadRequestError`, `ConflictError`, …), and one error
  handler turns them into a consistent JSON shape:
  `{ "error": { "code": "CONFLICT", "message": "Event code \"X\" already exists" } }`.
- **Configuration.** Production refuses to start without a `DATABASE_URL` or with a
  `JWT_SECRET` shorter than 32 characters, so the app can never fall back to a publicly
  known secret.

The frontend keeps all HTTP calls in `api/client.ts`, session state in `context/AuthContext.tsx`
and shared presentational primitives in `components/ui/`. Pages compose them.

```
.
├── backend/
│   ├── prisma/            schema, migrations, idempotent seed script
│   ├── src/               config, routes, middlewares, controllers, services, interfaces, repositories, validators
│   └── tests/             API integration tests and helpers
├── frontend/
│   └── src/               api, components (+ ui primitives), context, pages, config, utils, tests
├── docker/postgres/       creates the dev and test databases on first start
├── docs/                  test report and screenshots
├── prompts/               AI chat history (see "My AI Usage")
├── .github/workflows/     CI/CD pipeline
└── docker-compose.yml     local PostgreSQL 16
```

## API reference

All endpoints except `/api/auth/*` and `/api/health` need an `Authorization: Bearer <token>` header.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a user account and return `{ user, token }` |
| POST | `/api/auth/login` | Public | Log in and return `{ user, token }` |
| GET | `/api/events` | User | List upcoming events (admins may add `?includePast=true`) |
| GET | `/api/events/search` | User | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event (partial updates allowed) |
| DELETE | `/api/events/:id` | Admin | Delete an event and its bookings |
| POST | `/api/events/:id/book` | User | Book tickets with body `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | Admin | Add seats with body `{ "seats": 50 }` |
| GET | `/api/bookings/me` | User | The logged-in user's bookings, with event details |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a booking and return its seats |

Example event payload:

```json
{
  "eventCode": "CONC-2026-01",
  "name": "Midnight Synthwave Live",
  "venue": "Starlight Amphitheatre",
  "category": "concert",
  "dateTime": "2026-12-20T20:00:00.000Z",
  "ticketPrice": 75,
  "seatsAvailable": 120
}
```

## Running locally

### Prerequisites

- Node.js 22 or later, with npm 10
- Docker, for the local PostgreSQL database (or any PostgreSQL 14+ you point `DATABASE_URL` at)

### 1. Install and start the database

```bash
git clone https://github.com/ankit4565/Event-Ticket-Booking-System.git
cd Event-Ticket-Booking-System
npm install                 # installs both workspaces (backend and frontend)
npm run db:up               # PostgreSQL 16 on localhost:5432 with event_booking_dev and event_booking_test
```

### 2. Configure and prepare the backend

```bash
cp backend/.env.example backend/.env
npm --workspace=backend exec prisma migrate deploy   # create tables in event_booking_dev
npm --workspace=backend run prisma:seed              # demo users and sample events
```

| Variable | Example | Purpose |
| --- | --- | --- |
| `PORT` | `5001` | API port (the Vite dev proxy expects 5001) |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/event_booking_dev?schema=public` | PostgreSQL connection string |
| `JWT_SECRET` | any long random string | Signs tokens. Must be ≥ 32 characters in production |
| `JWT_EXPIRES_IN` | `24h` | Token lifetime |

### 3. Start both apps (two terminals)

```bash
npm run dev:backend    # API on http://localhost:5001
npm run dev:frontend   # app on http://localhost:5173 (proxies /api to the backend)
```

Open http://localhost:5173 and sign in with one of the demo accounts.

## Running the tests

The backend tests are integration tests against a real PostgreSQL database named
`event_booking_test`. They wipe it before every test, so the suite refuses to run against any
database whose name doesn't end in `_test`.

```bash
# once: create the tables in the test database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_booking_test?schema=public" \
  npm --workspace=backend exec prisma migrate deploy

npm test                 # backend, then frontend
npm run test:coverage    # same, with coverage reports
```

### Test report

Full output, with every test name and per-file coverage: [docs/test-report.md](docs/test-report.md).

| Suite | Tests | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- | --- |
| Backend | 43 passed | 95.08% | 84% | 98.71% | 96.04% |
| Frontend | 26 passed | 94.63% | 84.33% | 94.07% | 95.6% |

## TDD workflow

Features were built Red → Green → Refactor, and the commit history shows it. Each feature
starts with a `test(...)` commit that adds failing tests, followed by the `feat(...)` or
`fix(...)` commit that makes them pass, then any `refactor(...)`. For example:

```
b76a530 test(auth): add failing integration tests for user registration and login
3987921 feat(auth): implement user registration and login with JWT and SOLID layers
a0667be test(events): add failing integration tests for event CRUD, search, and add-seats
3affeb9 feat(events): implement protected event CRUD, search filters, and add-seats endpoint
2706088 test(bookings): add failing integration tests for booking, concurrency, and cancellation
c6103bb feat(bookings): implement transactional ticket booking, my bookings, and cancellation
5a732bb refactor(backend): extract shared asyncHandler for controllers and fix vitest ESM config
```

Run `git log --oneline` to see the full history.

## CI/CD and deployment

`.github/workflows/ci.yml` runs on every push and pull request to `main`:

1. **Backend:** starts a PostgreSQL 16 service, applies migrations, runs the tests with coverage and builds.
2. **Frontend:** runs the tests with coverage and builds.
3. **Deploy:** on `main`, after both jobs pass, triggers the Render and Vercel deploy hooks
   (stored as repository secrets).

| Part | Platform | Root directory | Build | Start |
| --- | --- | --- | --- | --- |
| Backend | Render | `backend` | `npm install && npm run build` | `npm run start:prod` (applies pending migrations, then starts) |
| Frontend | Vercel | `frontend` | `npm run build` | Static site. `vercel.json` proxies `/api/*` to Render and serves the SPA for all other routes |
| Database | Neon | | | Managed PostgreSQL. `DATABASE_URL` is set in Render's environment |

Production environment variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`,
`NODE_ENV=production`) live in the Render dashboard, never in the repository.

## My AI Usage

I used AI assistants throughout this kata and credited them on every commit where they helped,
with a `Co-authored-by` trailer (see `git log`). The complete, unedited chat history is in
[`prompts/`](prompts/).

### Tools I used

- **Gemini**, the agent built into the Antigravity IDE, for the first build of the project (backend and frontend).
- **Claude Code** with Claude Opus 5.5, running in the Antigravity IDE, for review, hardening,
  CI/CD, deployment and the UI redesign.

### How I used them

**Gemini: scaffolding and the first TDD pass**

- Set up the npm workspaces, the Dockerised PostgreSQL with separate dev and test databases,
  and the Prisma schema.
- Wrote the failing integration tests for auth, events and bookings from the requirements,
  then the implementations that made them pass. This followed the layered, interface-based
  design I asked for (routes → controllers → services → repositories).
- Generated the idempotent seed script and the first version of the React app with its UI tests.

**Claude Code: review, gaps and delivery**

- Reviewed the project against the brief and wrote failing tests for the gaps it found before fixing them:
  - a delete confirmation
  - sign-out when the token expires
  - clearer ticket-count validation
  - one-click demo accounts
- Added the GitHub Actions pipeline and the Render, Vercel and Neon deployment setup. It also
  diagnosed the first failed Render deploy from the logs: the compiled ES modules could not be
  resolved by Node, which was fixed by compiling to Node-compatible modules.
- Made production fail fast on a missing or weak `JWT_SECRET`, test first.
- Redesigned the UI to be minimalist and accessible, iterating on screenshots I shared of each page.
- In a final review against the brief:
  - It found that Prisma Client loads `backend/.env` before the test settings, so with `.env`
    pointing at the hosted database, a local test run could have wiped it. The fix loads
    `.env.test` first, and a guard refuses to reset any database not named `*_test`.
  - It added tests for error paths, removed unused code and wrote this README and the test report.

### Reflection

AI made the boilerplate (project setup, schema, test scaffolding) nearly free, which left more
of my time for the parts that need judgement: the business rules, concurrency and the edge
cases in the brief. Writing the tests first was what made AI-generated code safe to accept.
Every generated change had to pass tests that encoded the requirements, and when a suggestion
was wrong, a red test showed it straight away rather than in review.

AI was not a substitute for checking things myself. Some of the most valuable moments were
problems that only showed up outside the editor: a build that ran locally but failed on Render,
a CI job blocked by account settings, and a test setup that could have reached the live database.
In each case the AI was quick to diagnose once given the real logs, but I had to notice the
problem, decide on the fix and verify it. On balance it made me faster and pushed me towards
more tests and better documentation than I would have written in the same time. I treated its
output as a draft from a capable pair programmer, not as finished work.
