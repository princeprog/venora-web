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

- `app/`: routes only. Route groups: `(auth)` (centered pages outside the workspace: login, register, reset password, request demo, invitation link) and `(workspace)` (signed-in pages inside the sidebar shell; `admin/layout.tsx` limits `/admin/*` to the platform team). Pages read `params` and `searchParams` as promises, export `metadata`, and render a feature view.
- Screens that need a permission at the current business render through `RequirePermission` (`features/workspace/access-gate.tsx`) and remount per business (`key={businessId}`).
- `features/<feature>/`: the view and components for one area (`auth`, `workspace`, `dashboard`, `account`, `demo-request`, `invitation`, `admin/*`, `team`).
- Shared pieces in `components/shared/`: `Modal` (native `<dialog>` with `showModal()`; mark the field to focus with `data-autofocus`; inside it use `NativeSelect` and native checkboxes, because the page behind is inert), `ReasonModal` (actions recorded with a reason), `CopyField` (links shown once), `DataTable` (give each `<td>` a `data-label`; rows become cards in narrow containers), `StatusBadge` (text plus color), `PageHeader`, `QueryState` (loading and error with retry), `invitations/` (invitation table and the new-link dialog). Status and permission labels are in `lib/labels.ts`.
- `components/ui/` (shadcn primitives) and `components/shared/` (app components used by several features).
- `constants/api-config.ts`: every endpoint path. Nothing else writes endpoint strings.
- `services/request/api-request.ts`: the one fetch wrapper. It sends the session cookie, adds the CSRF header from the `XSRF-TOKEN` cookie (fetching `/auth/csrf` when missing, retrying once on `csrf_invalid`), turns `requestKey` into `Idempotency-Key`, and throws `ApiError` with the problem's `code` and field `errors`.
- `services/<feature>/`: plain async functions per API area.
- `hooks/queries/<feature>/` (query hooks and the key factory) and `hooks/mutation/<feature>/`. Keys for business data start with `['business', businessId, ...]`, so switching business never mixes caches. Sign-in, sign-out and register clear the cache.
- `lib/`: `query-client.ts` (a 401 anywhere sets the signed-in user to null), `safe-next.ts` (only same-site `next` paths), `form-errors.ts` (server field errors and focus), `format.ts` (pesos and Manila dates), `selected-business.ts`.
- `features/workspace/workspace-context.tsx`: `useWorkspace()` gives the user, memberships, selected business and `can(permission)`. Hiding a control is for convenience only; the API checks every action.
- The API is reached through the `/api/*` rewrite in `next.config.mjs`, so the session cookie is first-party.

## Forms

- `autocomplete` on every field (`username`, `current-password`, `new-password`, `name`, `email`).
- Server field errors set `aria-invalid` and show under the field; focus moves to the first invalid field. Form-level errors use `FormAlert` (`role="alert"`).
- Passwords use `PasswordInput` (show/hide button with `aria-pressed`). New passwords need at least 10 characters.

## Tests

- Specs are in `e2e/`. `*.phone.spec.ts` runs on a Pixel 7 viewport; other specs run on desktop Chrome. Time zone is Asia/Manila.
- `e2e/support/accounts.ts`: the platform admin made by the e2e profile (`admin@venora.test`), `uniqueEmail`, `signIn`, `register`, `signOut`. `e2e/support/api.ts`: `apiPost(page, path, body)` calls the API as the signed-in person, for setup whose screens come later.
- Use a separate browser context per person (`browser.newContext({ baseURL })`). Prefer `getByLabel(…, { exact: true })`: dialogs are named by their titles, so a partial label can match a dialog.
- Tests share one database, so use a fresh email per test and never depend on data left by another test.

## Conventions from the guide

- Light sidebar, white workspace, blue actions.
- On mobile, keep the date, total, required deposit and next action visible together.
- Show each booking status with text as well as color.
- Display times in the branch time zone, not the visitor's.
- After a reconnect, refresh calendar data before offering a slot.
