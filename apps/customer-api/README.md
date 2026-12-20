# Wissal Customer API

Standalone Cloudflare Workers backend for the new customer app. It does not use Firebase, Google Cloud, or the legacy `wissal-api` Worker.

## Runtime

- Cloudflare Worker: `wissal-customer-api`
- Database binding: existing Cloudflare D1 database `wissal-db`
- Authentication: Better Auth email/password with D1-backed sessions
- File storage: not configured yet; request-photo uploads return `501` until R2 is approved and enabled.

The Worker is isolated from the existing `wissal-api`. It does not alter or call that Worker.

## Required configuration

Local development defaults are in `wrangler.jsonc`. Before any real deployment, set:

- `API_ORIGIN`: the final HTTPS origin of this Worker.
- `APP_ORIGIN`: the final HTTPS origin of the customer frontend.
- `BETTER_AUTH_SECRET`: a strong random secret, stored as a Worker secret (never committed).

No deployment or secret creation has been performed.

## Database migrations

- `0001_better_auth.sql` adds Better Auth's own `user`, `session`, `account`, and `verification` tables.
- `0002_customer_api_indexes.sql` adds indexes for the existing Wissal domain tables.
- `0003_customer_lifecycle_outbox.sql` records pending reward/public-request lifecycle effects for later Cloudflare app integration.

All three migration files are committed but **have not been applied** to the Cloudflare D1 database. Existing domain tables were inspected read-only. No customer records were inserted or changed.

## Authentication

Better Auth endpoints are mounted at `/api/auth/*`, including:

- `POST /api/auth/sign-up/email`
- `POST /api/auth/sign-in/email`
- `POST /api/auth/sign-out`
- `GET /api/auth/get-session`

The frontend must send credentialed requests (`credentials: "include"`). Email verification delivery is not configured yet; do not treat email addresses as verified until a mail provider and verification flow are added.

## Customer API

All paths below are prefixed by `/api/v1/customer`. Profile, requests, quotes, favorites, reports, reviews, and notifications require an authenticated session. Categories, communes, artisan search/profile/portfolio, and `GET /health` are public.

| Function | Route |
|---|---|
| 01-01 Sign in | Better Auth `POST /api/auth/sign-in/email` |
| 01-02 Ensure profile | `GET/POST /profile` |
| 01-03 Update profile | `PATCH /profile` |
| 01-04 Get location | Browser Geolocation; remains client-side |
| 01-05 Search artisans | `GET /artisans?q=&categoryId=&commune=` |
| 01-06 List categories | `GET /categories` |
| 01-07 Artisan profile | `GET /artisans/:artisanId` |
| 01-08 Create request | `POST /requests` |
| 01-09 List requests | `GET /requests` |
| 01-10 Get quotes | `GET /requests/:requestId/quotes` |
| 01-11 Accept quote | `POST /requests/:requestId/quotes/:quoteId/accept` |
| 01-12 Cancel request | `POST /requests/:requestId/cancel` |
| 01-13 Submit review | `POST /requests/:requestId/reviews` |
| 01-14 Add/remove favorite | `POST/DELETE /favorites/:artisanId` |
| 01-15 Submit report | `POST /reports` |
| 01-16 Read notifications | `GET /notifications` |
| 01-17 Artisan portfolio | `GET /artisans/:artisanId/portfolio` |
| 01-18 Request details | `GET /requests/:requestId` |
| 01-19 Sign out | Better Auth `POST /api/auth/sign-out` |
| 01-20 List favorites | `GET /favorites` |
| 01-21 Mark notification read | `POST /notifications/:notificationId/read` |
| 01-22 Mark all read | `POST /notifications/read-all` |
| 01-23 Compare quotes | `GET /requests/:requestId/quotes/compare` |
| 01-24 Reject quote | `POST /requests/:requestId/quotes/:quoteId/reject` |
| 01-25 Confirm completion | `POST /requests/:requestId/complete` |
| 01-26 List reviewed requests | `GET /reviews/requests` |

The full routes are `/api/v1/customer` plus the route in the table.

## Current limits / next work

1. The customer registration screen and sign-up client have now been added. Continue reviewing the remaining customer UI flows and each API response against the app's types; the customer app source and package no longer import Firebase.
2. Configure and test Better Auth sign-up/sign-in/session handling after the frontend origin and secret are set.
3. Apply all three D1 migrations only after explicit approval.
4. Add R2-backed request photo upload after R2 activation is approved.
5. Add email verification delivery, rate limiting, and integration tests.
6. Process the lifecycle outbox after the rewards and public-marketplace consumers are migrated to Cloudflare.

No tests, build, lint, deploy, migration application, paid service activation, or production data writes have been run.

## Work log — 2026-12-20

### Implemented in source (not runtime-verified)

- Added the standalone `apps/customer-api` Cloudflare Worker source and Wrangler configuration, using the existing `wissal-db` D1 binding.
- Added Better Auth email/password endpoints and D1-backed sessions.
- Added customer API routes covering the 26 customer function entries listed above.
- Added D1 migration files for Better Auth tables, domain indexes, and the customer lifecycle outbox.
- Added customer frontend API client, response normalization, session-aware sign-in/profile/sign-out flow, and moved the customer functions to the new API.
- Added the customer registration form, password confirmation, minimum password length validation, and Better Auth email/password sign-up request. This is source-only and has not been runtime-tested.
- Added CustomerWorkspace.tsx and responsive styles, wiring the existing customer functions into the first authenticated workspace: artisan discovery/profile/portfolio/reporting, service request create/list/details, quote actions, completion/review, favorites, and notifications.
- Added customer-facing removal of saved artisans and per-notification / all-notification read actions.
- Removed the customer app's Firebase adapter and legacy service module; source search previously returned no Firebase references within `apps/customer`.
- Added lifecycle outbox writes for request publication and related future integrations. Events remain pending; no consumer is active.
- Kept request-photo upload unavailable until R2 is explicitly approved.

### Explicitly not done

- No Worker was created or deployed in the Cloudflare account.
- No D1 migration was applied; no D1 records were changed by this work.
- No Better Auth secret was created or stored.
- No R2 or paid service was activated.
- No build, lint, automated test, or integration test was run.
- No GitHub Actions workflow was run.
- Email verification delivery, rate limiting, and the customer registration UI remain incomplete.
- API/UI compatibility has not been runtime-verified.

### Immediate continuation

Wire customer location selection (01-04), finish reviewing source-level API response/type compatibility, and then prepare a separate review of domain-table compatibility before any runtime operations. Runtime checks, migrations, secrets, Worker creation/deployment, and paid services remain gated on explicit approval.


### Customer UI source status

- Implemented UI coverage: 01-01, 01-02, 01-03, 01-05 through 01-26 (including the locally implemented category list and local quote comparison).
- Customer location permission/selection (01-04) is now connected to the customer workspace as an explicit user action. Coordinates and accuracy remain in component memory only; they are not sent to the API or stored because no location fields/geocoding contract has been approved.
- These are code-level integrations only. No build, typecheck, browser session, customer API request, or Cloudflare Worker runtime verification has been performed.
- The current workspace is the first connected customer UI pass, not a final visual or accessibility review. API/database field compatibility remains unverified against the live D1 schema.

### Read-only D1 schema inspection — 2026-12-20

- Inspected D1 `sqlite_master` through a read-only SELECT only. Existing domain tables and the columns referenced by the customer API are present, including `users`, `user_private`, `artisans`, `artisan_achievements`, `service_requests`, `service_quotes`, `reviews`, `favorites`, `notifications`, and `abuse_reports`.
- The new Better Auth tables (`user`, `session`, `account`, `verification`) and `customer_lifecycle_events` were not present in the inspected schema, consistent with the migrations remaining unapplied.
- The inspection performed zero writes. No customer rows or existing domain records were read or modified as part of this schema check.
- This confirms table/column presence only; it does not replace runtime query, auth, or integration testing.


### Customer frontend/API source audit — 2026-12-20

- Reviewed the customer function wrappers, response normalizer, domain types, and Worker route handlers against the customer workspace calls.
- Source-level route matches were confirmed for artisan discovery/profile/portfolio, request create/list/detail/cancel, quote list/compare/accept/reject, service completion/review, favorites, reports, notifications, reviewed-request lookup, and customer profile operations.
- The Worker derives customer identity and display names from the authenticated Better Auth session/profile for request, review, and report writes; client-supplied display-name fields are not trusted for those records.
- The API normalizer maps D1 snake_case fields to the customer camelCase models, including timestamps, budget fields, notification read state, and JSON photo/commune arrays.
- Location detection is deliberately local-only; selecting a device location does not silently infer a commune or transmit precise coordinates.
- This is a source inspection, not proof that TypeScript compiles or SQL executes successfully. Remaining checks include auth schema/migrations, Better Auth session behavior, browser permissions/CORS/cookies, and end-to-end data flows.
