<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AI Agent Development Guide

This document provides essential guidelines for AI agents working on the Mirenta frontend — the public marketing site and org dashboard, built on Next.js 16 + Supabase Auth + the Mirenta FastAPI backend.

## Quick Commands

```bash
npm install         # install deps
npm run dev         # dev server, Turbopack, port 3000
npm run build       # production build (also runs the TypeScript check)
npm run start       # serve a production build
npm run lint        # eslint
npm run smoke       # plain-Node/tsx smoke script for lib/chat SSE folding (no Jest/Vitest in this repo)
npx tsc --noEmit    # standalone typecheck, faster than a full build
```

There's no Makefile here — these are the only project commands; there is no separate `make check`-style aggregate target.

## Project Structure

```
app/
  page.tsx, privacy-policy/, terms-and-conditions/   # public marketing site
  (auth-pages)/         # sign-in, sign-up, forgot-password
  auth/callback/         # OAuth / email-link code exchange
  api/conversations/[id]/messages/  # SSE proxy for chat turns (only product stream Route Handler)
  (dashboard)/            # chat, library, settings
components/
  auth/, chat/, landing/, file-viewer/, library/    # feature-grouped components
  shared/                                   # app-sidebar, theme-provider
  ui/                                        # shadcn/radix-ui primitives
lib/
  auth/actions.ts          # Server Actions (sign-up/sign-in/forgot-password) — only when UI writes exist
  chat/                     # Server Actions + SSE client + message-tree helpers for /chat
  library/                  # shared library-resource loader for /library and the chat side panel
  api/{client,auth,org,organizations,profiles,knowledge,lists,conversations,messages}.ts  # Mirenta API HTTP client
  supabase/{client,server,proxy}.ts          # Supabase Auth clients
  posthog-server.ts, utils.ts
hooks/                      # shared client hooks (e.g. use-mobile)
scripts/                    # standalone dev scripts (e.g. sse-smoke.ts, run via `npm run smoke`)
proxy.ts                   # Next.js 16's renamed middleware — session refresh + route gating
typings/index.d.ts          # hand-maintained `models` namespace mirroring API shapes
```

Every directory under `app/`, `components/`, and `lib/` has its own `CLAUDE.md` with implementation-level detail (endpoint-by-file maps, component responsibilities, etc.) — read the local one before working there. There is no `docs/` tree; those per-directory files are the living docs and are kept current as the code changes.

## Project Overview

This repo is the Next.js frontend for Mirenta, a platform for long-running agents that pursue an org-defined outcome over days to weeks (property management is the current beachhead — renter-showing scheduling — but the product is vertical-agnostic). **Supabase Auth** owns identity/sessions — there is no onboarding gate; sign-up redirects straight to `/chat` and auto-creates the user's first organization. **Product data** (orgs, profiles, knowledge, lists, chat) is served by the Mirenta API (`MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`) with the caller's Supabase JWT as Bearer. Server Actions wrap those HTTP calls for UI writes — do not add `app/api/*` routes for ordinary product mutations. **Chat token delivery** is the exception: `POST /api/conversations/{id}/messages` proxies `text/event-stream` from the Mirenta API (Realtime is not used). The outreach agent lives in mirenta-backend. See `lib/api/CLAUDE.md` for the endpoint-by-file map.

## Quick Reference: Critical Rules

### Next.js version rules
- Don't assume APIs from training data. Check `node_modules/next/dist/docs/` for this version's behavior before using an unfamiliar API.
- Route protection lives in root `proxy.ts` (Next 16's renamed `middleware.ts`) — there is deliberately no `middleware.ts` file.

### Data flow rules
- **Auth** uses `lib/supabase/server.ts` (cookies + `getUser` / `getSession`).
- **Product reads/writes** use `lib/api/*` with `requireAccessToken()` and `getPrimaryOrgId()` (`GET /organizations`). Never stash `org_id` in the JWT.
- **Two layers, different jobs:**
  - `lib/api/*` — thin HTTP client (token in, typed data out). Used by Server Components for **reads** and by actions for **writes**. No FormData, redirects, PostHog, or `revalidatePath`.
  - `lib/<feature>/actions.ts` — Server Actions for **UI mutations only**. Validate input, call `lib/api/*`, then analytics / `revalidatePath` / redirect. Create this file when a feature has forms/buttons that write — do not add empty stubs.
- **Writes** happen via those Server Actions — never via a new `app/api/*` route for ordinary mutations. Chat turns are the exception: `app/api/conversations/[id]/messages/route.ts` proxies SSE so the browser can stream with cookie auth while `MIRENTA_API_*` stays server-only. `app/auth/callback/route.ts` remains the auth Route Handler.
- No client-side data-fetching library (no SWR/React Query). Sync with `revalidatePath` or `router.refresh()`. Chat tokens arrive over SSE during the turn; reload via `GET .../messages`.

### Authorization rules
- **Never re-implement authorization in application code.** Trust the API + RLS. Resolve `org_id` only to build paths.
- There is **no** Supabase service-role / admin client in this repo. Profile/org setup goes through `/profiles/me` and `/organizations` — there is no onboarding step or flag to check.

### PostHog rules
- Every server-side event follows the same shape: `getPostHogClient()` → `identify`/`capture` → `await posthog.shutdown()`.
- Client-side PostHog is initialized in `instrumentation-client.ts`; don't call `posthog.init()` again elsewhere.

### UI rules
- Add new primitives via the shadcn CLI (`npx shadcn add <component>`), not hand-written.
- Tailwind v4 is configured via CSS in `app/globals.css` — no `tailwind.config.*`.
- Dark mode CSS exists but is forced off by `components/shared/theme-provider.tsx`.

### Types rules
- Row types live in the global `models` namespace in `typings/index.d.ts`, mirroring Mirenta API response shapes. Keep them in sync when the backend schema/API changes.

## Code Style Conventions

### TypeScript/React
- Server Components by default; add `"use client"` only when needed.
- Server Actions live one-per-feature under `lib/<feature>/actions.ts`.
- File and directory naming is kebab-case.
- Prefer the shared `models.*` types over re-declaring row shapes inline.

### Error handling
- Auth Server Actions communicate failure via `encodedRedirect("error", path, message)`.
- Dialog/form mutations return `{ error: string | null }`. API failures surface via `ApiError` from `lib/api/client.ts`.

## Authentication & Security

- Supabase Auth is the only identity system — the Mirenta API does not issue user tokens.
- `lib/auth/actions.ts` is the single entry point for sign-up, sign-in, and forgot-password. There is no onboarding flow: `signUpAction` redirects straight to `/chat` once Supabase returns a session, and best-effort auto-creates the user's first organization.
- `proxy.ts` + `lib/supabase/proxy.ts` centralize auth route gating (unauthenticated → `/sign-in`, signed-in on an auth route → `/chat`). There is no onboarding gate.
- Never put secrets in `NEXT_PUBLIC_*` vars. `MIRENTA_API_BASE_URL` / `MIRENTA_API_PREFIX` are server-only.

## Observability

- PostHog only (`posthog-js` / `posthog-node`). See `lib/CLAUDE.md` (`posthog-server.ts`) before adding events.

## Configuration Management

- Env vars: two Supabase public keys, `MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`, two PostHog — see `.env.example`.
- Website and API **must** share the same Supabase project (JWT verification).

## Key Dependencies

- **Next.js 16** (App Router, Turbopack) / **React 19**
- **Supabase** (`@supabase/ssr`, `@supabase/supabase-js`) — Auth only from this app
- **Mirenta API** — product domain over HTTP
- **shadcn** / **radix-ui** — UI primitives (`radix-nova` style)
- **Tailwind CSS v4** — CSS-based config
- **framer-motion** — landing-page reveal animations only
- **posthog-js** / **posthog-node** — analytics
- **react-markdown** / **remark-gfm** — privacy policy

## 10 Commandments for This Project

1. Reads belong in Server Components; writes belong in Server Actions — never add a new `app/api/*` route for ordinary mutations (chat SSE proxy is the documented exception).
2. Never re-implement authorization in application code; trust the API + RLS.
3. Product data goes through `lib/api/*` with Bearer tokens — not direct PostgREST for orgs/profiles/knowledge/lists.
4. Every server-side PostHog capture follows `identify`/`capture` → `await shutdown()`.
5. Add new UI primitives via `npx shadcn add`, not hand-written components.
6. Keep `typings/index.d.ts` in sync with Mirenta API response shapes.
7. `lib/auth/actions.ts` is the only auth module — don't create a parallel one.
8. Check `node_modules/next/dist/docs/` before relying on a Next.js API you're unsure about.
9. No client-side data-fetching library — sync the UI with `revalidatePath`/`router.refresh()`.
10. Run `npm run build` (or at least `npx tsc --noEmit` and `npm run lint`) before considering a change done.

## Common Pitfalls to Avoid

- ❌ Adding an `app/api/*` route instead of a Server Action (except the chat SSE proxy)
- ❌ Querying product tables via Supabase JS instead of the Mirenta API
- ❌ Stashing `org_id` in JWT metadata as the source of truth
- ❌ Empty `lib/<feature>/actions.ts` stubs, or Server Actions that `fetch` the API directly (skipping `lib/api/*`)
- ❌ Putting FormData parsing, redirects, or PostHog inside `lib/api/*`
- ❌ Forgetting `await posthog.shutdown()` after a server-side capture
- ❌ Hand-rolling a UI primitive instead of using the shadcn CLI
- ❌ Assuming `middleware.ts` is the right filename — it's `proxy.ts`
- ❌ Recreating a second auth module alongside `lib/auth/actions.ts`
- ❌ Pointing this app at a different Supabase project than the API

## When Making Changes

Before modifying code:
1. Read the existing implementation first, including the local `CLAUDE.md` for the directory you're changing.
2. Check `lib/api/CLAUDE.md` (endpoint-by-file map) and `typings/index.d.ts` (row shapes) for existing patterns.
3. Prefer Server Actions + `lib/api/*` over new abstractions.
4. Keep `typings/index.d.ts` and the relevant `CLAUDE.md` files in sync with API/auth-flow changes.
5. Run `npm run lint` and `npm run build` before finishing.

## References

- Next.js docs for this version: `node_modules/next/dist/docs/`
- [Supabase Documentation](https://supabase.com/docs)
- [shadcn Documentation](https://ui.shadcn.com/docs)
- [PostHog Documentation](https://posthog.com/docs)
- This repo's docs (checked in next to the code they describe, not a central `docs/` tree): [app/CLAUDE.md](app/CLAUDE.md), [components/CLAUDE.md](components/CLAUDE.md), [lib/CLAUDE.md](lib/CLAUDE.md), [lib/api/CLAUDE.md](lib/api/CLAUDE.md), [lib/auth/CLAUDE.md](lib/auth/CLAUDE.md), [lib/chat/CLAUDE.md](lib/chat/CLAUDE.md), [lib/library/CLAUDE.md](lib/library/CLAUDE.md), [lib/supabase/CLAUDE.md](lib/supabase/CLAUDE.md)
