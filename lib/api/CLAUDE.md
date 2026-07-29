# lib/api/

Thin wrappers around the Mirenta backend HTTP API. Every function here takes `accessToken` as its first argument and calls `apiFetch` from `client.ts`.

Do **not** put FormData parsing, redirects, PostHog, or `revalidatePath` here — those belong in `lib/<feature>/actions.ts` (or the Server Component / page for reads).

## client.ts — the shared fetch layer

- `getApiRoot()` / `apiUrl(path)` = `MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX` (default `/api` if unset). Both are server-only env vars (no `NEXT_PUBLIC_` prefix) — throws if `MIRENTA_API_BASE_URL` is missing.
- `apiFetch<T>(path, { accessToken, method?, body? })` — sets `Authorization: Bearer <accessToken>`, `Accept: application/json`, and `Content-Type: application/json` only when `body` is present. Always `cache: "no-store"`.
- Response handling: `204` → returns `undefined as T`. Otherwise reads the body as text and tries `JSON.parse`; on parse failure it falls back to the raw text.
- `ApiError extends Error` — has a `status: number` field. On a non-OK response, the thrown message is: the backend's `detail` field if the JSON body is an object with a non-null `detail` (FastAPI-style error shape), else the raw text body if non-empty, else `` `Request failed with status ${status}` ``. Callers in `lib/*/actions.ts` catch on `error instanceof ApiError` to get a user-facing message — don't throw a different error type from a new `lib/api/*` function or that pattern breaks.

## auth.ts — where the JWT actually comes from

`requireAccessToken()` calls `lib/supabase/server.ts`'s `createClient()` (cookie-based), then `supabase.auth.getUser()` — redirects to `/sign-in` if no user — then a **second** call, `supabase.auth.getSession()`, to pull `session.access_token` (redirects to `/sign-in` if missing too). That `access_token` is the literal Bearer token sent to the backend; there is no separate token minting anywhere in this repo. Returns `{ userId, accessToken }`.

## org.ts vs organizations.ts — not redundant, different layers

- **`organizations.ts`** — raw CRUD against `/organizations`: `listOrganizations`, `createOrganization` (POST), `updateOrganization` (PATCH `/organizations/{orgId}`).
- **`org.ts`** — a helper built *on top of* `organizations.ts`. `getPrimaryOrgId()` just calls `listOrganizations()` and returns `orgs[0]?.id ?? null` (there's no real "primary org" concept server-side — it's just "first org returned"). `requirePrimaryOrgId()` throws if none exists. Feature code resolves org id via `org.ts`, not by calling `listOrganizations` directly.

## Other files → endpoints

- **`conversations.ts`** — `GET|POST /organizations/{orgId}/conversations`, `GET|PATCH|DELETE /conversations/{id}`.
- **`messages.ts`** — `GET /conversations/{id}/messages`, `POST /messages/{id}/cancel`. Creating a message streams over SSE via the Route Handler proxy (not `apiFetch`).
- **`knowledge.ts`** — `GET /organizations/{orgId}/knowledge`, `GET /organizations/{orgId}/knowledge/{articleId}`, `POST /organizations/{orgId}/knowledge`, `PATCH /organizations/{orgId}/knowledge/{articleId}`.
- **`lists.ts`** — `GET /organizations/{orgId}/lists`, `POST /organizations/{orgId}/lists`, `GET|PATCH /lists/{listId}`, `GET /lists/{listId}/items`.
- **`profiles.ts`** — `GET /profiles/me`, `PATCH /profiles/me`.

When a dashboard feature needs mutations from the UI, add `lib/<feature>/actions.ts` that calls these helpers — don't invent a parallel fetch layer. Chat mutations live in `lib/chat/actions.ts`.
