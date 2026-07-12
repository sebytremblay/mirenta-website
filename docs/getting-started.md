# Getting Started

## Prerequisites

- Node.js 20+
- npm (the repo ships a `package-lock.json`)
- A [Supabase](https://supabase.com) project shared with the Mirenta backend (Auth + the same Postgres the API uses)
- The Mirenta API running locally or at `https://mirenta-backend.onrender.com` (must expose `GET /organizations`, `GET`/`PATCH /profiles/me`, contacts, knowledge)
- A [PostHog](https://posthog.com) project, if you want analytics locally (optional — see below)

## 1. Clone and install

```bash
git clone <repo-url> mirenta-website && cd mirenta-website
npm install
```

## 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in (see [Configuration](./configuration.md)):

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — same project the API verifies JWTs against
- `MIRENTA_API_BASE_URL` — e.g. `https://mirenta-backend.onrender.com` or `http://localhost:8000`
- `MIRENTA_API_PREFIX` — `/api` on Render today; `/api/v1` for the local backend default
- `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` — non-empty strings (Server Actions call PostHog unconditionally)

Product schema lives in the **mirenta-backend** migrations, not this repo's older `docs/schema.sql`. Types in `typings/index.d.ts` mirror API response shapes.

## 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 4. Walk through the app

1. Visit `/sign-up`, create an account, confirm via email (or the Supabase Auth dashboard).
2. Onboarding: `/onboarding/name` → `/onboarding/company` → `/onboarding/website` → `/onboarding/ready` — profile + org writes go through the Mirenta API.
3. You land on `/contacts`. Add contacts or a `/knowledge` article; activity on a contact detail page comes from the contact timeline API.

See [Architecture](./architecture.md) and [Authentication](./authentication.md).