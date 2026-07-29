# lib/auth/

`actions.ts` is the single Server Action module for sign-up/sign-in/forgot-password (see AGENTS.md). There is no onboarding flow — `signUpAction` redirects straight to `/chat` once Supabase returns a session.

- `signUpAction` expects the Supabase project to auto-confirm email (no confirmation step), so `supabase.auth.signUp()` returns a `session` immediately. If `data.session` is missing (confirmation re-enabled), it falls back to the "check your email" success message instead of redirecting.
- On success it also auto-creates the user's first organization via `createOrganization()`. When the landing page passed `?website=` (forwarded as a hidden form field), org `name` / `slug` come from the first word of that website (`www.acme.com` → name `Acme`, slug `acme-xxxx`) and `website_url` is the normalized URL (`https://…`). Without a website, name comes from the email: local part for consumer inboxes (gmail/outlook/…), otherwise the email domain label. Org creation is best-effort — a failure there doesn't block the redirect to `/chat`.
- Every action follows the same shape: attempt the mutation → on failure `encodedRedirect("error", path, message)` → on success, PostHog `identify`/`capture` → `await shutdown()` → `redirect()`. Match this shape for new auth actions rather than inventing a new error-handling pattern.
