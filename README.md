# Mirenta Website

The public marketing site and org dashboard for Mirenta — a platform for long-running agents. An organization defines an outcome, and an agent (in mirenta-backend) texts and calls a contact over days to weeks until that outcome is reached. Property managers are the current beachhead: an agent answers a phone number renters call, checks availability, schedules a showing, and follows up. This repo is the Next.js frontend: marketing site plus the authenticated dashboard.

Built with **Next.js 16** (App Router, Turbopack), **Supabase Auth**, and the **Mirenta FastAPI** product API.

> **Note:** This codebase runs Next.js 16, which has breaking changes from earlier versions (e.g. `middleware.ts` is renamed `proxy.ts`). See [AGENTS.md](AGENTS.md) before assuming APIs from your training data still apply.

---

## What's included

- **Public marketing site** — landing page, changelog, privacy policy
- **Org dashboard** — Chat, Library, Settings
- **Supabase Auth**, SSR cookie-based sessions, with route gating in `proxy.ts`
- **Mirenta API** for orgs, profiles, knowledge, and related product data (`MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`)
- **Server Actions** for UI mutations (`lib/<feature>/actions.ts`) that call the thin `lib/api/*` HTTP client
- **PostHog** analytics (client + server)

## Quickstart

```bash
git clone <repo-url> mirenta-website && cd mirenta-website
cp .env.example .env       # fill in Supabase Auth, Mirenta API base/prefix, PostHog
npm install
npm run dev                # starts the app on port 3000
```

Open [http://localhost:3000](http://localhost:3000).

> See [docs/getting-started.md](docs/getting-started.md) for full setup. The website and API must share the same Supabase project.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Getting Started](docs/getting-started.md) | Prerequisites, env, first run |
| [Architecture](docs/architecture.md) | Auth + API data flow, route map |
| [Configuration](docs/configuration.md) | Environment variables, `next.config.ts`, shadcn |
| [Authentication](docs/authentication.md) | Supabase Auth, onboarding, Bearer API calls |
| [Database](docs/database.md) | API-facing domains (profiles, orgs, contacts, knowledge, timeline) |
| [Observability](docs/observability.md) | PostHog event taxonomy |

## Project structure

```
app/
  page.tsx, changelog/, privacy-policy/   # public marketing site
  (auth-pages)/        # sign-in, sign-up, forgot-password
  auth/callback/        # OAuth / email-link code exchange (Route Handler)
  api/conversations/[id]/messages/  # chat SSE proxy (Route Handler)
  (dashboard)/           # chat, library, settings
components/
  auth/, chat/, landing/, file-viewer/, shared/, ui/
lib/
  auth/actions.ts                      # Server Actions (add per feature when UI writes exist)
  api/                                 # Mirenta API HTTP client (reads + writes)
  chat/                                # chat actions + SSE client
  supabase/{client,server,proxy}.ts    # Auth only
proxy.ts
typings/index.d.ts
```

## FAQ

**What is this?**
The Next.js frontend for Mirenta. Auth is Supabase; product data is the Mirenta API.

**Is the outreach agent in this repo?**
No — see mirenta-backend.

**Which environment variables do I need?**
Supabase URL + publishable key, `MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`, and two PostHog vars. See [docs/configuration.md](docs/configuration.md).

**Where's `middleware.ts`?**
There isn't one — Next.js 16 uses `proxy.ts`.

**How do I add a new dashboard mutation?**
Add or extend `lib/api/<feature>.ts` for the HTTP call, then add a Server Action in `lib/<feature>/actions.ts` that validates input, calls the API helper, and `revalidatePath`s. Don't create empty action stubs ahead of time.

**Stuck in a redirect loop between `/sign-in` and `/onboarding/*`?**
Usually `profiles.onboarding_completed` and `user_metadata.onboarding_completed` are out of sync. See [docs/authentication.md](docs/authentication.md).

**401s from the Mirenta API?**
Confirm shared Supabase project with the API, and that `MIRENTA_API_PREFIX` matches the deployed API (`/api` on Render today).
