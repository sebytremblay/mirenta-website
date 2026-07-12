# Authentication

Mirenta uses **Supabase Auth** for identity — sign-up, sign-in, and session cookies. The Mirenta API never issues its own user token; it verifies the Supabase JWT and scopes product data via RLS / membership checks.

```
Client → Supabase Auth (signup / password grant)
Client → Next.js (cookie session)
Next.js → Mirenta API with Authorization: Bearer <access_token>
```

## Supabase clients

Two client factories in `lib/supabase/`:

| File | Client | Used for |
| --- | --- | --- |
| `client.ts` | `createBrowserClient` (publishable key) | Client Components (currently unused by product data paths) |
| `server.ts` | `createServerClient`, cookies via `next/headers` | Auth session, `getUser` / `getSession` for Bearer tokens |

There is **no** service-role / admin client in this repo. Onboarding profile and org writes go through the API (`PATCH /profiles/me`, `POST`/`PATCH /organizations`).

## API access

`lib/api/auth.ts` → `requireAccessToken()` validates the user and returns `session.access_token` for `lib/api/client.ts` (`apiFetch`). Org discovery uses `GET /organizations` via `getPrimaryOrgId` — not JWT metadata.

## Sign-up / sign-in / onboarding

All auth and onboarding mutations live in **`lib/auth/actions.ts`** (`"use server"`) — the single entry point:

- `signUpAction`, `signInAction`, `forgotPasswordAction` — Supabase Auth
- `saveNameAction` — `PATCH /profiles/me` `{ full_name }`
- `saveCompanyAction` — `GET /organizations` then create or update via API
- `saveWebsiteAction` — `PATCH /organizations/{id}` `{ website_url }`
- `completeOnboardingAction` — `PATCH /profiles/me` `{ onboarding_completed: true }` **and** `supabase.auth.updateUser({ data: { onboarding_completed: true } })` so `proxy.ts` can gate without an extra round-trip
- `signOutAction`

Each action also emits a PostHog event via `getPostHogClient()` — see [Observability](./observability.md).

## Route gating (`proxy.ts`)

Next.js 16 renamed `middleware.ts` to **`proxy.ts`**. Root `proxy.ts` delegates to `updateSession()` in `lib/supabase/proxy.ts`, which:

1. Refreshes the Supabase session (`supabase.auth.getUser()`).
2. Applies route gating from `user_metadata.onboarding_completed`:

| Situation | Requested path | Result |
| --- | --- | --- |
| No user | `/onboarding/*` or `/contacts`, `/knowledge` (or legacy `/dashboard`) | Redirect to `/sign-in` |
| No user | Public path (`/`, `/auth/*`, `/privacy-policy`, `/about-us`, `/changelog`) | Allowed |
| User, not onboarded | Anything except `/onboarding/*` or a public path | Redirect to `/onboarding/name` |
| User, onboarded | `/sign-in`, `/sign-up`, `/forgot-password`, or any `/onboarding/*` | Redirect to `/contacts` |
| Everything else | — | Allowed |

Some dashboard layouts additionally re-check `getUser()` server-side — belt-and-suspenders on top of the proxy.

## OAuth / email-link callback

`app/auth/callback/route.ts` is the only Route Handler in the app. It exchanges the `code` query param for a session via `exchangeCodeForSession` and redirects to `?next=` if present, defaulting to `/contacts`.

## Troubleshooting

**Redirect loop between `/sign-in` and `/onboarding/*`** — usually means `profiles.onboarding_completed` and `user_metadata.onboarding_completed` have drifted. `completeOnboardingAction` sets both; update both if debugging by hand.

**401 from the Mirenta API** — confirm the website and API share the **same Supabase project** (`NEXT_PUBLIC_SUPABASE_URL` vs the API's `SUPABASE_JWKS_URL`), and that `MIRENTA_API_BASE_URL` / `MIRENTA_API_PREFIX` match the deployed API (production Render uses prefix `/api`).

**401 / "Auth session missing" from Supabase** — confirm `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and that cookies aren't being stripped.
