# lib/auth/

`actions.ts` is the single Server Action module for sign-up/sign-in/forgot-password/onboarding (see AGENTS.md). One gotcha worth knowing before touching the onboarding flow:

- **`saveCompanyAction` branches on whether an org already exists**: it calls `listOrganizations()` and, if any exist, `updateOrganization()`s the first one's name; only if none exist does it `createOrganization()` — generating a `slug` as `slugify(name) + "-" + random 4-char suffix`. This means re-running onboarding (e.g. a user who abandons and restarts) updates the existing org in place rather than creating a duplicate.
- Onboarding is a fixed linear redirect chain, each step redirecting to the next on success: `name → company → website → ready` (`completeOnboardingAction`). `completeOnboardingAction` sets `onboarding_completed: true` in **both** places — the backend profile (`updateMyProfile`) and Supabase user metadata (`supabase.auth.updateUser`) — because `lib/supabase/proxy.ts` route-gates on the Supabase metadata copy, not the backend profile.
- Every action follows the same shape: try the mutation → on `ApiError` call `encodedRedirect("error", path, message)` → on success, PostHog `identify`/`capture` → `await shutdown()` → `redirect()` to the next step. Match this shape for any new onboarding step rather than inventing a new error-handling pattern.
