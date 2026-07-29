# lib/api/

Thin wrappers around the Mirenta backend HTTP API. Every function here takes `accessToken` as its first argument and calls `apiFetch` from `client.ts`.

## client.ts — the shared fetch layer

- `getApiRoot()` = `MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX` (default `/api` if unset). Both are server-only env vars (no `NEXT_PUBLIC_` prefix) — throws if `MIRENTA_API_BASE_URL` is missing.
- `apiFetch<T>(path, { accessToken, method?, body? })` — sets `Authorization: Bearer <accessToken>`, `Accept: application/json`, and `Content-Type: application/json` only when `body` is present. Always `cache: "no-store"`.
- Response handling: `204` → returns `undefined as T`. Otherwise reads the body as text and tries `JSON.parse`; on parse failure it falls back to the raw text.
- `ApiError extends Error` — has a `status: number` field. On a non-OK response, the thrown message is: the backend's `detail` field if the JSON body is an object with a non-null `detail` (FastAPI-style error shape), else the raw text body if non-empty, else `` `Request failed with status ${status}` ``. Every caller in `lib/*/actions.ts` catches on `error instanceof ApiError` to get a user-facing message — don't throw a different error type from a new `lib/api/*` function or that pattern breaks.

## auth.ts — where the JWT actually comes from

`requireAccessToken()` calls `lib/supabase/server.ts`'s `createClient()` (cookie-based), then `supabase.auth.getUser()` — redirects to `/sign-in` if no user — then a **second** call, `supabase.auth.getSession()`, to pull `session.access_token` (redirects to `/sign-in` if missing too). That `access_token` is the literal Bearer token sent to the backend; there is no separate token minting anywhere in this repo. Returns `{ userId, accessToken }`.

## org.ts vs organizations.ts — not redundant, different layers

- **`organizations.ts`** — raw CRUD against `/organizations`: `listOrganizations`, `createOrganization` (POST), `updateOrganization` (PATCH `/organizations/{orgId}`).
- **`org.ts`** — a helper built *on top of* `organizations.ts`. `getPrimaryOrgId()` just calls `listOrganizations()` and returns `orgs[0]?.id ?? null` (there's no real "primary org" concept server-side — it's just "first org returned"). `requirePrimaryOrgId()` throws if none exists. Every feature action (contacts, knowledge, onboarding) calls `getPrimaryOrgId`/`getPrimaryOrgId` from `org.ts`, never `listOrganizations` from `organizations.ts` directly, to resolve the org id for a path.

## Other files → endpoints

- **`conversations.ts`** — `GET/POST /organizations/{orgId}/conversations`, `GET/PATCH/DELETE /conversations/{id}`.
- **`messages.ts`** — `GET/POST /conversations/{id}/messages`, `POST /messages/{id}/cancel`. Create returns the streaming assistant row; token deltas arrive via Supabase Realtime on `messages`.
- **`knowledge.ts`** — `GET /organizations/{orgId}/knowledge`, `POST /organizations/{orgId}/knowledge`, `PATCH /organizations/{orgId}/knowledge/{knowledgeId}`. Note: **there is no `GET /knowledge/{id}` backend route used here** — `getKnowledgeArticle()` fetches the *full list* via `listKnowledgeArticles` and finds the entry client-side, throwing `"Knowledge article not found"` if absent. Fine at current scale; will need a real single-entry endpoint if the knowledge list grows.
- **`lists.ts`** — `GET /organizations/{orgId}/lists`. `getList()` fetches the full list via `listLists` and finds the entry client-side (same pattern as knowledge).
- **`profiles.ts`** — `GET /profiles/me`, `PATCH /profiles/me`.
