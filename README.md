# Mirenta Website

The public marketing site and org dashboard for Mirenta — a platform for long-running agents. An organization defines an outcome, and an agent (in mirenta-backend) texts and calls a contact over days to weeks until that outcome is reached. Property managers are the current beachhead: an agent answers a phone number renters call, checks availability, schedules a showing, and follows up. This repo is the Next.js frontend: marketing site plus the authenticated dashboard.

Built with **Next.js 16** (App Router, Turbopack), **Supabase Auth**, and the **Mirenta FastAPI** product API.

> **Note:** This codebase runs Next.js 16, which has breaking changes from earlier versions (e.g. `middleware.ts` is renamed `proxy.ts`). See [AGENTS.md](AGENTS.md) before assuming APIs from your training data still apply.

---

## What's included

- **Public marketing site** — landing page, privacy policy, terms and conditions
- **Org dashboard** — Chat, Library, Settings
- **Supabase Auth**, SSR cookie-based sessions, with route gating in `proxy.ts` — no onboarding step; sign-up goes straight to `/chat` and auto-creates the user's first organization
- **Mirenta API** for orgs, profiles, knowledge, lists, and chat (conversations/messages) (`MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`)
- **Server Actions** for UI mutations (`lib/<feature>/actions.ts`) that call the thin `lib/api/*` HTTP client
- **Chat token streaming** over SSE via a same-origin Route Handler (`app/api/conversations/[id]/messages/route.ts`) — cookie auth in, Bearer JWT to the Mirenta API, `text/event-stream` out
- **PostHog** analytics (client + server)

## Quickstart

```bash
git clone <repo-url> mirenta-website && cd mirenta-website
cp .env.example .env       # fill in Supabase Auth, Mirenta API base/prefix, PostHog
npm install
npm run dev                # starts the app on port 3000
```

Open [http://localhost:3000](http://localhost:3000). The `.env` values above are the full setup — the website and API must share the same Supabase project.

## Documentation

There's no central `docs/` tree — each directory under `app/`, `components/`, and `lib/` carries its own `CLAUDE.md` with implementation-level detail, kept next to the code it describes:

| Guide | What it covers |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Rules, conventions, critical dos/don'ts for this repo |
| [app/CLAUDE.md](app/CLAUDE.md) | Route groups, Route Handlers, page/layout responsibilities |
| [components/CLAUDE.md](components/CLAUDE.md) | Component directory map |
| [lib/CLAUDE.md](lib/CLAUDE.md) | `api/` vs `<feature>/actions.ts` split, loose helper files |
| [lib/api/CLAUDE.md](lib/api/CLAUDE.md) | Mirenta API HTTP client, endpoint-by-file map |
| [lib/auth/CLAUDE.md](lib/auth/CLAUDE.md) | Sign-up/sign-in/forgot-password, org auto-creation |
| [lib/chat/CLAUDE.md](lib/chat/CLAUDE.md) | Chat Server Actions, SSE streaming, message tree |
| [lib/library/CLAUDE.md](lib/library/CLAUDE.md) | Library resource loading |
| [lib/supabase/CLAUDE.md](lib/supabase/CLAUDE.md) | The three Supabase clients and route gating |

## Project structure

```
app/
  page.tsx, privacy-policy/, terms-and-conditions/  # public marketing site
  (auth-pages)/        # sign-in, sign-up, forgot-password
  auth/callback/        # OAuth / email-link code exchange (Route Handler)
  api/conversations/[id]/messages/  # chat SSE proxy (Route Handler)
  (dashboard)/           # chat, library, settings
components/
  auth/, chat/, landing/, file-viewer/, library/, shared/, ui/
lib/
  auth/actions.ts                      # Server Actions (add per feature when UI writes exist)
  api/                                 # Mirenta API HTTP client (reads + writes)
  chat/                                # chat actions + SSE client
  library/                             # library resource loader
  supabase/{client,server,proxy}.ts    # Auth only
hooks/                                 # shared client hooks (e.g. use-mobile)
scripts/                               # standalone dev scripts (e.g. sse-smoke.ts, run via `npm run smoke`)
proxy.ts
typings/index.d.ts
```

## FAQ

**What is this?**
The Next.js frontend for Mirenta. Auth is Supabase; product data is the Mirenta API.

**Is the outreach agent in this repo?**
No — see mirenta-backend.

**Which environment variables do I need?**
Supabase URL + publishable key, `MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`, and two PostHog vars — see `.env.example`.

**Where's `middleware.ts`?**
There isn't one — Next.js 16 uses `proxy.ts`.

**How do I add a new dashboard mutation?**
Add or extend `lib/api/<feature>.ts` for the HTTP call, then add a Server Action in `lib/<feature>/actions.ts` that validates input, calls the API helper, and `revalidatePath`s. Don't create empty action stubs ahead of time.

**Is there an onboarding flow?**
No. `signUpAction` (`lib/auth/CLAUDE.md`) redirects straight to `/chat` once Supabase returns a session and best-effort auto-creates the user's first organization. `proxy.ts` only gates on auth, not onboarding state.

**How does chat streaming work?**
User turns POST to `app/api/conversations/[id]/messages/route.ts`, a same-origin Route Handler that swaps the cookie session for a Bearer JWT and proxies `text/event-stream` from the Mirenta API — see `lib/chat/CLAUDE.md`. This is the one sanctioned exception to "writes go through Server Actions," since Server Actions can't stream a response.

**401s from the Mirenta API?**
Confirm shared Supabase project with the API, and that `MIRENTA_API_PREFIX` matches the deployed API (`/api` on Render today).
