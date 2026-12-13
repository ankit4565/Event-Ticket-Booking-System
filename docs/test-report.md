# Test Report

Generated on 2026-12-13 by running both suites locally with coverage
(Node 22, PostgreSQL 16 via `docker compose`). CI runs the same suites on every push to `main`.

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
| ----- | ---------- | ----- | ---------- | -------- | --------- | ----- |
| Backend | 5 passed (5) | 43 passed (43) | 95.08% | 84% | 98.71% | 96.04% |
| Frontend | 5 passed (5) | 26 passed (26) | 94.63% | 84.33% | 94.07% | 95.6% |

Reproduce with:

```bash
npm run db:up            # PostgreSQL with event_booking_dev and event_booking_test
npm run test:coverage    # backend, then frontend
```

## Backend: `npm --workspace=backend run test:coverage`

Integration tests drive the real Express app through Supertest against the
`event_booking_test` PostgreSQL database.

```text
 RUN  v5.1.2 backend
      Coverage enabled with v8

 ✓ tests/auth.test.ts > Auth API (/api/auth) > POST /api/auth/register > registers a new user with USER role and returns a JWT token 191ms
 ✓ tests/auth.test.ts > Auth API (/api/auth) > POST /api/auth/register > ignores role escalation in request body and always assigns USER 121ms
 ✓ tests/auth.test.ts > Auth API (/api/auth) > POST /api/auth/register > rejects duplicate email registration with 409 123ms
 ✓ tests/auth.test.ts > Auth API (/api/auth) > POST /api/auth/register > rejects invalid input (bad email or short password) with 400 5ms
 ✓ tests/auth.test.ts > Auth API (/api/auth) > POST /api/auth/login > logs in with valid credentials and returns JWT token 230ms
 ✓ tests/auth.test.ts > Auth API (/api/auth) > POST /api/auth/login > rejects invalid password with 401 232ms
 ✓ tests/auth.test.ts > Auth API (/api/auth) > POST /api/auth/login > rejects non-existent email with 401 121ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > Authentication > rejects unauthenticated booking and listing requests with 401 87ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/events/:id/book > books tickets, calculates totalPrice, and decrements seatsAvailable 25ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/events/:id/book > rejects non-integer, zero, or negative ticket counts without changing seats 18ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/events/:id/book > rejects booking more tickets than seatsAvailable without changing seats 16ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/events/:id/book > rejects booking a past event 16ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/events/:id/book > returns 404 when booking a non-existent event 15ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/events/:id/book > prevents overselling under concurrent booking requests 33ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > GET /api/bookings/me > returns only the logged-in user bookings with event details 34ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/bookings/:id/cancel > cancels a booking, restores seatsAvailable, and blocks double-cancel 32ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/bookings/:id/cancel > forbids cancelling another user booking with 403 20ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/bookings/:id/cancel > rejects cancelling a booking after the event has started 15ms
 ✓ tests/bookings.test.ts > Bookings API (/api/events/:id/book & /api/bookings) > POST /api/bookings/:id/cancel > returns 404 when cancelling a non-existent booking 14ms
 ✓ tests/events.test.ts > Events API (/api/events) > Authentication & Authorization > rejects unauthenticated access to GET /api/events with 401 74ms
 ✓ tests/events.test.ts > Events API (/api/events) > Authentication & Authorization > rejects a forged or malformed bearer token with 401 17ms
 ✓ tests/events.test.ts > Events API (/api/events) > Authentication & Authorization > rejects regular USER creating an event with 403 19ms
 ✓ tests/events.test.ts > Events API (/api/events) > POST /api/events (Admin only) > creates a new event and returns 201 21ms
 ✓ tests/events.test.ts > Events API (/api/events) > POST /api/events (Admin only) > rejects duplicate eventCode with 409 17ms
 ✓ tests/events.test.ts > Events API (/api/events) > GET /api/events & GET /api/events/search > lists only upcoming events ordered by dateTime ascending 19ms
 ✓ tests/events.test.ts > Events API (/api/events) > GET /api/events & GET /api/events/search > searches upcoming events by name, venue, category, date range, and price range 28ms
 ✓ tests/events.test.ts > Events API (/api/events) > GET /api/events & GET /api/events/search > rejects inverted ranges and malformed filter values with a clear 400 20ms
 ✓ tests/events.test.ts > Events API (/api/events) > GET /api/events & GET /api/events/search > includes past events only when an admin asks for them 18ms
 ✓ tests/events.test.ts > Events API (/api/events) > PUT /api/events/:id, DELETE /api/events/:id & POST /api/events/:id/add-seats > allows admin to update event and rejects colliding eventCode 23ms
 ✓ tests/events.test.ts > Events API (/api/events) > PUT /api/events/:id, DELETE /api/events/:id & POST /api/events/:id/add-seats > allows admin to delete an event and rejects regular user 19ms
 ✓ tests/events.test.ts > Events API (/api/events) > PUT /api/events/:id, DELETE /api/events/:id & POST /api/events/:id/add-seats > allows admin to add valid whole-number seats and rejects invalid counts 19ms
 ✓ tests/events.test.ts > Events API (/api/events) > PUT /api/events/:id, DELETE /api/events/:id & POST /api/events/:id/add-seats > returns 404 when updating, deleting, or adding seats to an unknown event 17ms
 ✓ tests/env.test.ts > buildEnv > in production > uses the provided configuration 2ms
 ✓ tests/env.test.ts > buildEnv > in production > refuses to start without JWT_SECRET, so tokens can never be signed with a known default 1ms
 ✓ tests/env.test.ts > buildEnv > in production > rejects a JWT_SECRET shorter than 32 characters 0ms
 ✓ tests/env.test.ts > buildEnv > in production > refuses to start without DATABASE_URL 0ms
 ✓ tests/env.test.ts > buildEnv > outside production > falls back to local development defaults 0ms
 ✓ tests/env.test.ts > buildEnv > outside production > accepts a short JWT_SECRET for local and test runs 0ms
 ✓ tests/testDatabase.test.ts > assertTestDatabase > accepts a database whose name ends in _test 2ms
 ✓ tests/testDatabase.test.ts > assertTestDatabase > refuses the local development database 0ms
 ✓ tests/testDatabase.test.ts > assertTestDatabase > refuses a hosted production database 0ms
 ✓ tests/testDatabase.test.ts > assertTestDatabase > does not echo credentials from the connection string in the error 1ms
 ✓ tests/testDatabase.test.ts > assertTestDatabase > refuses when DATABASE_URL is missing or not a URL 0ms

 Test Files  5 passed (5)
      Tests  43 passed (43)
   Start at  13:42:20
   Duration  2.89s (tests 74%, import 21%, worker 3%, transform 2%)

    Isolate  5 workers spawned · ~89ms startup each (spawn + environment, per file)
             at least ~355ms faster with isolate: false — reuses workers across files instead of one per file

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   95.08 |       84 |   98.71 |   96.04 |                   
 src               |   95.65 |      100 |      50 |   95.65 |                   
  app.ts           |   95.65 |      100 |      50 |   95.65 | 42                
 src/controllers   |   94.91 |    79.48 |     100 |     100 |                   
  ...Controller.ts |   83.33 |       50 |     100 |     100 | 10-27             
  ...Controller.ts |     100 |    84.84 |     100 |     100 | 19,40-41,44-50    
 src/middlewares   |   79.41 |       60 |     100 |   79.41 |                   
  ...Middleware.ts |   88.23 |       75 |     100 |   88.23 | 23,38             
  errorHandler.ts  |   54.54 |       40 |     100 |   54.54 | 30-41             
 src/repositories  |    98.5 |    91.11 |     100 |   98.46 |                   
  ...Repository.ts |   97.14 |    93.75 |     100 |   97.14 | 120               
  ...Repository.ts |     100 |    89.65 |     100 |     100 | 48,51             
 src/services      |   98.27 |    94.73 |     100 |   98.27 |                   
  ...ingService.ts |   83.33 |       75 |     100 |   83.33 | 9                 
  eventService.ts  |     100 |    96.29 |     100 |     100 | 51                
 src/utils         |   83.33 |       60 |     100 |   83.33 |                   
  http.ts          |   83.33 |       60 |     100 |   83.33 | 7                 
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 95.08% ( 271/285 )
Branches     : 84% ( 126/150 )
Functions    : 98.71% ( 77/78 )
Lines        : 96.04% ( 267/278 )
================================================================================
```

## Frontend: `npm --workspace=frontend run test:coverage`

Component and flow tests with Vitest, React Testing Library and jsdom. The API
is mocked at the `fetch` boundary.

```text
 RUN  v5.1.2 frontend
      Coverage enabled with v8

 ✓ src/tests/bookings.test.tsx > My Bookings > labels confirmed bookings for events that already happened as Past, without a Cancel button 247ms
 ✓ src/tests/bookings.test.tsx > My Bookings > shows an empty state that links back to the events list 69ms
 ✓ src/tests/admin.test.tsx > Admin event management > loads past events too, so admins can manage every event 130ms
 ✓ src/tests/auth.test.tsx > Authentication > shows the API error message when login fails and stays on the login page 525ms
 ✓ src/tests/dashboard.test.tsx > Events dashboard > sends the chosen filters to the search endpoint and shows only matching events 556ms
 ✓ src/tests/admin.test.tsx > Admin event management > pre-fills the form when editing and sends the changes with PUT 446ms
 ✓ src/tests/app.test.tsx > StagePass Frontend SPA > redirects unauthenticated visitors to Login and signs in to show Events Dashboard 597ms
 ✓ src/tests/app.test.tsx > StagePass Frontend SPA > disables Book button when event is sold out or already started, and books available event 216ms
 ✓ src/tests/app.test.tsx > StagePass Frontend SPA > shows My Bookings and allows cancelling an upcoming confirmed booking 55ms
 ✓ src/tests/auth.test.tsx > Authentication > registers a new account, stores the session and opens the dashboard 274ms
 ✓ src/tests/auth.test.tsx > Authentication > logs out, clears the stored session and returns to the login page 91ms
 ✓ src/tests/dashboard.test.tsx > Events dashboard > resets the filters and reloads every upcoming event 291ms
 ✓ src/tests/auth.test.tsx > Authentication > keeps regular users out of the admin console 51ms
 ✓ src/tests/auth.test.tsx > Authentication > sends the bearer token with authenticated requests 25ms
 ✓ src/tests/auth.test.tsx > Authentication > signs the user out and returns to login when the session token has expired 56ms
 ✓ src/tests/admin.test.tsx > Admin event management > shows the server error when an event code is already taken 409ms
 ✓ src/tests/auth.test.tsx > Authentication > signs in with one click using the USER demo account 50ms
 ✓ src/tests/auth.test.tsx > Authentication > signs in with one click using the ADMIN demo account 48ms
 ✓ src/tests/dashboard.test.tsx > Events dashboard > previews the total price and rejects more tickets than seats available without calling the API 221ms
 ✓ src/tests/admin.test.tsx > Admin event management > adds seats to an event 121ms
 ✓ src/tests/admin.test.tsx > Admin event management > rejects an invalid seat count without calling the API 75ms
 ✓ src/tests/admin.test.tsx > Admin event management > deletes an event only after the admin confirms 88ms
 ✓ src/tests/dashboard.test.tsx > Events dashboard > shows the server error inside the modal when booking is rejected 147ms
 ✓ src/tests/app.test.tsx > StagePass Frontend SPA > allows ADMIN users to access Admin Console and create an event 552ms
 ✓ src/tests/dashboard.test.tsx > Events dashboard > confirms a successful booking and refreshes seat availability 160ms
 ✓ src/tests/dashboard.test.tsx > Events dashboard > opens an accessible dialog with ticket stepper buttons that closes on Escape 95ms

 Test Files  5 passed (5)
      Tests  26 passed (26)
   Start at  13:42:24
   Duration  3.28s (tests 42%, environment 36%, import 12%, setup 6%, transform 2%, worker 2%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   94.63 |    84.33 |   94.07 |    95.6 |                   
 src               |    87.5 |    83.33 |     100 |     100 |                   
  App.tsx          |    87.5 |    83.33 |     100 |     100 | 18                
 src/api           |   97.14 |       92 |   93.33 |     100 |                   
  client.ts        |   97.14 |       92 |   93.33 |     100 | 34,82             
 src/components    |   96.87 |    91.83 |   95.45 |    98.3 |                   
  ...ketsModal.tsx |      95 |    85.18 |   91.66 |   97.29 | 110               
 src/context       |   93.33 |       75 |     100 |   92.85 |                   
  AuthContext.tsx  |   93.33 |       75 |     100 |   92.85 | 21,75             
 src/pages         |   93.13 |    77.37 |   91.56 |    93.6 |                   
  ...ventsPage.tsx |   92.85 |    84.48 |   94.11 |   94.44 | ...38,255,270,327 
  ...boardPage.tsx |   89.13 |    74.28 |   79.16 |   88.63 | ...32,157-167,188 
  LoginPage.tsx    |     100 |     87.5 |     100 |     100 | 24                
  ...kingsPage.tsx |   92.68 |       70 |     100 |   91.89 | 40,73,90          
  RegisterPage.tsx |   95.23 |       50 |     100 |   95.23 | 27                
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 94.63% ( 388/410 )
Branches     : 84.33% ( 210/249 )
Functions    : 94.07% ( 143/152 )
Lines        : 95.6% ( 370/387 )
================================================================================
```
