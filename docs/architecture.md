# Architecture

Mirenta's frontend is a Next.js 16 (App Router, Turbopack) application. **Supabase Auth** owns identity and session cookies. **Product data** (organizations, contacts, knowledge, contact timeline) goes through the Mirenta FastAPI backend (`MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`, e.g. `https://mirenta-backend.onrender.com` + `/api`), using the caller's Supabase access token as a Bearer credential. Server Actions wrap those API calls; there is still no `app/api/*` directory in this repo beyond the auth callback.

```
                     ┌────────────────────────────┐
   Browser  ───────► │   Next.js (App Router)      │
                     │   Server Components (reads)│
                     │   Server Actions (writes)   │
                     │   proxy.ts (session + gating)│
                     └──────┬──────────────┬──────┘
                            │              │
                            │              ▼
                            │     Mirenta API (/api/…)
                            │     Bearer: Supabase JWT
                            │              │
                            ▼              ▼
                     Supabase Auth    Supabase Postgres
                     (identity)       (RLS / service role)
```

The outreach agent that texts/calls patients lives in the Mirenta backend / worker. The dashboard reads contact activity via `GET /organizations/{org_id}/contacts/{id}/timeline` (signals, tasks, interactions) — not via direct table access.

## Route map

```
app/
├── page.tsx, about-us/, changelog/, privacy-policy/     # public marketing site
├── (auth-pages)/           sign-in, sign-up, forgot-password
├── auth/callback/route.ts # OAuth / email-link code exchange (the one Route Handler)
├── onboarding/             name → company → website → ready
└── (dashboard)/            contacts, contacts/[id], knowledge, knowledge/[id]
```

- **Route groups** (`(auth-pages)`, `(dashboard)`) organize layouts without adding URL segments.
- `proxy.ts` (root) is Next 16's renamed `middleware.ts` — it and `lib/supabase/proxy.ts` gate every one of these route groups by auth + onboarding state. Full detail in [Authentication](./authentication.md).

## Reads, writes, and the API client

- **Auth** stays on Supabase (`lib/supabase/server.ts`, `lib/auth/actions.ts` for sign-up/sign-in).
- **Product reads/writes** go through `lib/api/*` (`apiFetch` + domain wrappers). Server Components and Server Actions call `requireAccessToken()`, resolve the org with `GET /organizations` (`getPrimaryOrgId`), then hit org-scoped endpoints.
- Mutations still live in Server Actions (`lib/*/actions.ts`); they call the API instead of PostgREST. Sync the UI with `revalidatePath` / `router.refresh()`.
- Do **not** stash `org_id` in the Supabase JWT — membership is discovered via `GET /organizations`.

## Types

Row shapes are hand-maintained as a global `models` namespace in `typings/index.d.ts`, mirroring the Mirenta API response models (contacts, knowledge, timeline, organizations, profiles). Keep them in sync when the backend schema changes.

## UI

- Tailwind CSS v4 (CSS-based config in `app/globals.css`, no `tailwind.config.*` file) with shadcn's `radix-nova` style and oklch color tokens.
- Dark mode exists (CSS variables are defined) but is forced off by `components/shared/theme-provider.tsx`, toggleable with the `d` hotkey outside form fields.
- `framer-motion` powers landing-page reveal animations (`lib/reveal.tsx`); dashboard UI otherwise avoids animation libraries.
