# app/

Router for the Next.js App Router tree. `AGENTS.md` already covers: `proxy.ts` (not `middleware.ts`) does route gating, Server Components by default. Route Handlers: `auth/callback/route.ts` (OAuth exchange) and `api/conversations/[id]/messages/route.ts` (chat SSE proxy).

## Route groups

- **`(auth-pages)/`** — `layout.tsx` only sets metadata (title "Mirenta | Auth") and a flex wrapper; it has no auth/redirect logic of its own. `sign-in/` and `sign-up/` are email/password only — no social sign-in today.
- **`(dashboard)/`** — `layout.tsx` loads the session + profile + sidebar nav lists (chats / lists / docs) for the shell. Route gating lives in `proxy.ts` (`lib/supabase/proxy.ts`) — auth-only, no onboarding step. Protected path prefixes today: `/chat`, `/library`, `/settings` (plus legacy `/lists` / `/knowledge` / `/contacts` / `/dashboard` prefixes; `/lists` and `/knowledge` redirect to `/library`).
  - Icon-rail flyouts (shadcn `DropdownMenu`, `side="right"`) open from Chats / Lists / Docs — selecting a name navigates; the rail itself stays put.
  - `settings/page.tsx` assumes `orgs[0]` is the org (single-org-per-user model) — no org switcher.
- **`auth/callback/route.ts`** — exchanges the code, then redirects to the `next` query param (default `/chat`).
- **`api/conversations/[id]/messages/route.ts`** — cookie session → Bearer → proxies Mirenta `text/event-stream` for chat turns. Sets `maxDuration` because a turn can go silent for tens of seconds while a `task` delegation runs; the hosting plan's own ceiling still applies on top.

## Other routes

- **`privacy-policy/`**, **`terms-and-conditions/`** — read the matching markdown file out of `public/` at request time and render it with `react-markdown`.
- **root `layout.tsx`** — wraps everything in `ThemeProvider`; no auth logic. Root `page.tsx` (marketing home) is fully static, no data fetching.

There is no `changelog/` route today — the public site is landing + auth + privacy/terms + the dashboard listed above.

Product **reads** in pages/layouts call `lib/api/*` directly. Product **writes** from the UI go through `lib/<feature>/actions.ts` Server Actions. Chat user turns stream via the SSE proxy above.
