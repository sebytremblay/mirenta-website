# Configuration

## Environment variables

All config comes from environment variables, loaded from `.env` (copy `.env.example` to start):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client + server | Supabase project API URL (Auth) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client + server | Supabase publishable/anon key |
| `MIRENTA_API_BASE_URL` | Server only | Mirenta API origin, e.g. `https://mirenta-backend.onrender.com` or `http://localhost:8000` |
| `MIRENTA_API_PREFIX` | Server only | API path prefix (matches backend `API_V1_STR`). Production Render: `/api`; local backend default: `/api/v1` |
| `NEXT_PUBLIC_POSTHOG_KEY` | Client + server | PostHog project API key |
| `NEXT_PUBLIC_POSTHOG_HOST` | Client + server | PostHog ingestion host (paired with the `/ingest` rewrite below) |

Optional:

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Server | Site origin used in password-reset redirect URLs |

Anything prefixed `NEXT_PUBLIC_` is inlined into the client bundle at build time — don't put secrets there. `MIRENTA_API_BASE_URL` / `MIRENTA_API_PREFIX` are server-only; the website and API must share the same Supabase project.

## `next.config.ts`

- **`images.remotePatterns`** — allows `next/image` to load from the Supabase storage host. Update the hostname if you point Auth at a different Supabase project.
- **`rewrites()`** — proxies `/ingest/*` to PostHog's ingestion hosts. This is what `NEXT_PUBLIC_POSTHOG_HOST` and `instrumentation-client.ts`'s `api_host: "/ingest"` rely on.
- **`skipTrailingSlashRedirect: true`** — disables Next's automatic trailing-slash redirect.

## `components.json` (shadcn)

Style is `radix-nova` with a `neutral` base color and CSS variables (`app/globals.css`, no separate `tailwind.config.*` — this is Tailwind v4's CSS-first config). Aliases: `@/components`, `@/lib/utils`, `@/components/ui`, `@/lib`, `@/hooks`. There's also a custom registry, `@shadcnblocks`.

To add a new shadcn component or block, use the CLI rather than hand-writing it:

```bash
npx shadcn add <component>
npx shadcn add @shadcnblocks/<block>
```
