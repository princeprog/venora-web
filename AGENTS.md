# venora-web

Frontend for Venora: guest booking, Venora Business and Venora Admin. Read `../CLAUDE.md` first for the product, the rules that must always hold, and open questions. Page routes are in `../docs/api-and-delivery.md`.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, pnpm.
- shadcn/ui on Base UI (style `base-vega`): compose with the `render` prop, not `asChild`. Lucide icons, Recharts. Components are in `components/ui`; reuse them before adding new ones.
- TanStack Query 5 for remote data. Playwright for browser tests.
- Follow the `nextjs-project-structure` and `modern-web-guidance` skills.

## Commands

- Install: `pnpm install`
- Run: `pnpm dev` (expects the API on http://localhost:8080; set `VENORA_API_URL` to change it)
- Check: `pnpm typecheck` and `pnpm lint`
- Build: `pnpm build`
- Browser tests: `pnpm test:e2e`. Playwright starts the API with its `e2e` profile on port 8081 (database `venora-db-e2e`, emptied and migrated on every start) and a production build of this app on port 3100 (built into `.next-e2e`). Ports 8081 and 3100 must be free.

## Code layout

Every call to the API goes `component -> hook -> service -> apiRequest -> fetch`.

- `app/`: routes only. Route groups: `(guest)` (public pages without an account: `/b/[slug]` rendered on the server with `findVenuePage`, `/b/[slug]/book`, `/checkout/[token]`, `/booking/[token]`; the token pages set `referrer: "no-referrer"` and are not indexed), `(auth)` (centered pages outside the workspace: login, register, reset password, request demo, invitation link) and `(workspace)` (signed-in pages inside the sidebar shell; `admin/layout.tsx` limits `/admin/*` to the platform team). Pages read `params` and `searchParams` as promises, export `metadata`, and render a feature view.
- Screens that need a permission at the current business render through `RequirePermission` (`features/workspace/access-gate.tsx`) and remount per business (`key={businessId}`).
- `features/<feature>/`: the view and components for one area (`auth`, `workspace`, `dashboard`, `account`, `demo-request`, `invitation`, `admin/*`, `team`, `venue/*`, `operations/*`, `subscription`). `venue/` holds setup: `setup` (`/onboarding` checklist, test booking, publish), `settings`, `branches` (list, detail with weekly hours, special dates and court sections), `spaces` (list, detail with photos, booking rules and own hours), `pricing` (`?space=` opens one space), `services` (extras) and `maintenance` (closures). `venue/components/` has the branch picker, the hours editor, `HoursSummary` (no `"use client"`, so the public venue page renders it on the server) and the problem list for `missing` and `references`. `guest/` holds the public side: `venue` (venue page, "Find my booking"), `book` (the three steps and the sticky bar that keeps the date, total, deposit and next action in view; the quote is made when a time is picked, and a `slot_taken` conflict offers its `alternatives`), `checkout` (instructions, countdown, proof upload), `booking` (status, payments, cancel by code) and `components` (`CodeEntry` for 6-digit codes with one-time-code autofill and WebOTP, `Countdown`, `BookingSummary`, `TemporalGate`). `operations/` is the day's work: `calendar` (a CSS grid with 15-minute rows and a column per space; `useCalendarStream` refreshes it on each pushed event and after a reconnect; the new-booking dialog quotes, then books a walk-in or phone booking), `front-desk` (`/check-ins`), `reservations` (list, detail with every desk action, the desk payment, move, extend and cancel dialogs), `payments` (proof queue and the person's shift: open, count and close), `reports` (the report, days and branch live in `?report=&from=&to=&branch=`; the switcher is links with `aria-current`, not tabs). `subscription/` is the owner's plan, invoices and reported payments; `admin/billing` is the platform team's queue and invoices. The dashboard's `TodayCard` shows front-desk counts and today's verified money.
- Shared pieces in `components/shared/`: `Modal` (native `<dialog>` with `showModal()`; `size="wide"` for two-column forms; mark the field to focus with `data-autofocus`; inside it use `NativeSelect` and native checkboxes, because the page behind is inert), `form-fields` (`TextField`, `TextAreaField`, `SelectField`, `PesoField`, `TimeSelectField`, `CheckboxField`: label, hint and server error wired to the control), `ReasonModal` (actions recorded with a reason), `CopyField` (links shown once), `DataTable` (give each `<td>` a `data-label`; rows become cards in narrow containers), `StatusBadge` (text plus color), `PageHeader`, `QueryState` (loading and error with retry), `invitations/` (invitation table and the new-link dialog), `work-branch` (`WithWorkBranch` and `BranchPicker`: the branch a person works at, remembered per business in `localStorage`; views remount per branch with `key={work.branch.id}`). Status and permission labels are in `lib/labels.ts` (bookings, refunds, subscriptions, invoices and billing payments too).
- `components/ui/` (shadcn primitives) and `components/shared/` (app components used by several features).
- `constants/api-config.ts`: every endpoint path. Nothing else writes endpoint strings.
- `services/request/api-request.ts`: the one fetch wrapper. It sends the session cookie, adds the CSRF header from the `XSRF-TOKEN` cookie (fetching `/auth/csrf` when missing, retrying once on `csrf_invalid`), turns `requestKey` into `Idempotency-Key`, and throws `ApiError` with the problem's `code` and field `errors`.
- `services/<feature>/`: plain async functions per API area. `services/guest/public-venue.server.ts` (`server-only`) fetches the venue page for server components from `VENORA_API_URL`, cached for 60 seconds.
- `hooks/queries/<feature>/` (query hooks and the key factory) and `hooks/mutation/<feature>/`. Keys for business data start with `['business', businessId, ...]`, so switching business never mixes caches; guest keys start with `['guest', ...]` and use the space or the booking link token. Guest availability refetches every 30 seconds, and a guest's booking polls while held or under review, because staff change it on their side. Day-to-day data sits under `['business', id, 'operations']` and reports under `['business', id, 'reports']`; every desk action invalidates both, and a pushed calendar event does the same. The proof queue refetches every 30 seconds and the front desk every minute, in case the stream is down. Owner billing sits under the subscription key, the platform team's under `['admin', 'billing']`. Sign-in, sign-out and register clear the cache.
- `lib/`: `query-client.ts` (a 401 anywhere sets the signed-in user to null), `safe-next.ts` (only same-site `next` paths), `form-errors.ts` (server field errors, focus, and `problemList` for lists a conflict carries), `format.ts` (pesos, centavos from peso input, percentages from basis points, durations, instants in a time zone), `selected-business.ts`.
- Venue dates and times are wall-clock values in the branch time zone: `lib/dates.ts` works on them with Temporal (`Temporal.PlainDate`, `PlainTime`, `PlainDateTime`), never `Date`. `lib/temporal.ts` uses the browser's Temporal and loads `temporal-polyfill` only where it is missing; the workspace shell waits for it (`useTemporalReady`), so views can call the date helpers directly. Guest pages wrap client views in `TemporalGate`, and server components `await loadTemporal()` before formatting. "24:00" means the end of the day.
- Links that look like buttons are `<Link className={buttonVariants(...)}>`. A Base UI `Button` rendered as a link gets `role="button"`.
- `features/workspace/workspace-context.tsx`: `useWorkspace()` gives the user, memberships, selected business and `can(permission)`. Hiding a control is for convenience only; the API checks every action.
- The API is reached through the `/api/*` rewrite in `next.config.mjs`, so the session cookie is first-party.

## Forms

- `autocomplete` on every field (`username`, `current-password`, `new-password`, `name`, `email`).
- Server field errors set `aria-invalid` and show under the field; focus moves to the first invalid field. Form-level errors use `FormAlert` (`role="alert"`).
- Passwords use `PasswordInput` (show/hide button with `aria-pressed`). New passwords need at least 10 characters.
- Staff type money in pesos (`PesoField`); convert with `pesosToCentavos` before sending and `centavosToPesos` to fill a form. Percentages are typed as percent and sent as basis points.
- Native checkboxes, radios and progress bars take the brand blue from `accent-color` on `body`; `globals.css` draws checkboxes itself where `accent-color` is unsupported. Do not give `<progress>` a height or background, which drops its native styling.

## Tests

- Specs are in `e2e/`. `*.phone.spec.ts` runs on a Pixel 7 viewport; other specs run on desktop Chrome. Time zone is Asia/Manila.
- `e2e/support/accounts.ts`: the platform admin made by the e2e profile (`admin@venora.test`), `uniqueEmail`, `signIn`, `register`, `signOut`. `e2e/support/api.ts`: `apiSend(page, method, path, body)` and `apiPost` call the API as the signed-in person, for setup a test does not cover through the screens (a refused CSRF token is fetched again). `e2e/support/venue.ts`: `publishedVenue(browser, { keepOwner?, opens? })` (a published venue with Court A, made through the API; `keepOwner` returns the owner's signed-in page as `owner`). `e2e/support/messages.ts`: `latestCode(adminPage, destination, after?)` reads a guest code from what Venora sent, through the API's e2e-only `GET /api/v1/admin/e2e/messages?to=`. `e2e/support/dates.ts`: `manilaDay(daysFromNow)`, `manilaHour()`. `first-demonstration.spec.ts` is the guide's first demonstration across a phone and a desktop, and `front-desk.spec.ts` books a walk-in from the calendar; both book today, so they skip after 23:00 at the venue. `e2e/support/people.ts`: `personPage(browser)` (a separate browser per person) and `ownerWithBusiness(browser)` (a new business with an approved owner, made through the API).
- Use a separate browser context per person (`browser.newContext({ baseURL })`). Prefer `getByLabel(…, { exact: true })`: dialogs are named by their titles, so a partial label can match a dialog.
- Tests share one database, so use a fresh email per test and never depend on data left by another test.

## Conventions from the guide

- Light sidebar, white workspace, blue actions.
- On mobile, keep the date, total, required deposit and next action visible together.
- Show each booking status with text as well as color.
- Display times in the branch time zone, not the visitor's.
- Stick bars to the bottom with `max(0.75rem, env(safe-area-inset-bottom, 0px))` padding, and give the page scroll padding (see `[data-booking-bar]` in `globals.css`) so a focused field is not hidden behind it.
- After a reconnect, refresh calendar data before offering a slot.
