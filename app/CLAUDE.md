# app/

Router for the Next.js App Router tree. `AGENTS.md` already covers: `proxy.ts` (not `middleware.ts`) does route gating, `auth/callback/route.ts` is the one Route Handler in the repo, Server Components by default.

## Route groups

- **`(auth-pages)/`** — `layout.tsx` only sets metadata (title "Mirenta | Auth") and a flex wrapper; it has no auth/redirect logic of its own. `sign-in/` and `sign-up/` both have a commented-out Google OAuth button + `<OrDivider />` — dead code, not wired up.
- **`(dashboard)/`** — `layout.tsx` does its own `supabase.auth.getUser()` check and redirects to `/sign-in` if unauthenticated. This duplicates `proxy.ts`'s gate (defense in depth); it does **not** check onboarding status — onboarding gating happens only in `proxy.ts`. Every page in this group independently calls `requireAccessToken()` + `getPrimaryOrgId()` and redirects to `/onboarding/name` if there's no org — there's no shared data-fetch wrapper.
  - Gotcha: `proxy.ts`'s `isProtected` check includes `pathname.startsWith("/dashboard")`, but `(dashboard)` is a route group — no URL is ever actually `/dashboard/*`. That branch is dead code; the real protected paths are `/contacts`, `/knowledge`, `/settings`. If you add a new top-level page under `(dashboard)/`, add its path prefix to `isProtected` in `lib/supabase/proxy.ts` for parity (the layout's own `getUser()` check already covers the unauthenticated case either way).
  - `settings/page.tsx` assumes `orgs[0]` is the org (single-org-per-user model) — no org switcher.
- **`onboarding/`** — `layout.tsx` is pure presentation (centers content); it does **not** gate on `onboarding_completed` itself. That check lives entirely in `proxy.ts` (`lib/supabase/proxy.ts`), which reads `user.user_metadata.onboarding_completed` and redirects `/onboarding/name` ↔ `/contacts` accordingly. Steps run name → company → website → ready, each a separate Server Action in `lib/auth/actions.ts` that redirects on success — there's no shared multi-step form state.
- **`auth/callback/route.ts`** — exchanges the code, then redirects to the `next` query param, defaulting to `/contacts` (not `/dashboard`).

## Other routes

- **`changelog/`** — static content from `lib/changelog.ts`. `[version]/entry.tsx` and the `changelog/page.tsx` logo alt text, plus `[version]/page.tsx`'s metadata fallback description, still say "Rundraft" (pre-rebrand leftover) instead of "Mirenta" — don't copy that string if you touch this route.
- **root `layout.tsx`** — wraps everything in `ThemeProvider`; no auth logic. Root `page.tsx` (marketing home) is fully static, no data fetching.
