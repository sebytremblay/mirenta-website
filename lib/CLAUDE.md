# lib/

Router for `lib/`. See `mirenta-website/AGENTS.md` for the data-flow/auth/PostHog rules that govern the subdirectories below (`api/`, `auth/`, `supabase/`).

## `api/` vs `<feature>/actions.ts`

- **`api/`** — thin Mirenta HTTP client. Server Components call it for reads; Server Actions call it for writes.
- **`<feature>/actions.ts`** — `"use server"` UI mutation entry points only. Add when a feature has forms/buttons that write; do not create empty stubs. Today: `auth/actions.ts` (sign-in/up), `chat/actions.ts` (start/cancel/analytics, plus `refreshConversationAction` — a read the client polls to resume a turn after a reload; turns stream via SSE), and `library/actions.ts` (`loadLibraryResourceAction` for the chat side panel — a read opened from the client).
- **`library/`** — shared `loadLibraryResource` helper + types for `LibraryResourceView`.

## Loose files in this directory

- **`posthog-server.ts`** — `getPostHogClient()` builds a *new* `PostHog` client per call (`flushAt: 1, flushInterval: 0`, i.e. flush immediately, no batching) since server actions are short-lived. Always call `await posthog.shutdown()` after use or the event may not flush before the function returns — this is enforced by convention, not by the helper itself.
- **`utils.ts`** — grab-bag: `cn()` (clsx + tailwind-merge), `encodedRedirect(type, path, message)` (the redirect helper every auth/onboarding Server Action failure path uses — appends `?error=`/`?success=` query params), `formatDate()`, `formatDuration()` (compact turn wall clock, e.g. `1m 12s`, for the collapsed agent-step summary), and `formatPhone()` (formats E.164/10-digit US numbers as `+1 (415) 555-0142` for display; returns the raw value unchanged if it doesn't match a recognized US shape).

There is no `/changelog` route or changelog data source in this repo today — if one gets added, it belongs here (e.g. `lib/changelog.ts`) plus a matching `app/changelog/` route, not as an orphaned helper.
