# Database

Mirenta's data lives in a single Supabase Postgres project shared with the Mirenta API. This website does **not** query product tables directly — Server Components and Server Actions call the Mirenta API (`MIRENTA_API_BASE_URL` + `MIRENTA_API_PREFIX`) with the caller's Supabase JWT. Canonical migrations live in mirenta-backend; [`docs/schema.sql`](./schema.sql) is a local mirror.

Row types are hand-maintained in [`typings/index.d.ts`](../typings/index.d.ts) as a global `models` namespace (e.g. `models.IContact`), mirroring API response shapes.

## Tables

| Table | Purpose |
| --- | --- |
| `organizations` | A clinic or clinic group: `name`, unique `slug`, `website_url`, `phone`, `timezone` (default `America/Los_Angeles`). |
| `organization_members` | Join table, PK `(org_id, user_id)`, `role` is `owner` \| `admin` \| `member` (`org_member_role` enum). |
| `profiles` | 1:1 with `auth.users`. `full_name`, `avatar_url`, `onboarding_completed`. Auto-created by the `handle_new_user()` trigger on signup. |
| `contacts` | Pet-owner identity + reachability: `org_id`, `external_id`, name, `phone` (E.164), `email` (`citext`), `timezone`, `status` (`active`\|`paused`\|`archived`\|`dnc`), `attributes` (jsonb). Unique on `(org_id, external_id)` and `(org_id, phone)`. |
| `contact_state` | 1:1 mutable workflow state the decision engine reads: `current_state`, `goal`, Temporal ids, attempt counters, `memory_summary`, free-form `data`. |
| `consent` | Per-channel, append-only consent log (`channel`, `granted`, `source`, `occurred_at`). Never update in place — revoke + re-grant. |
| `signals` | Everything that kicks off or re-enters the agent loop (`signal_type` / `signal_status`). Nullable `contact_id` until resolved. |
| `tasks` | Scheduled executable events from the decision engine (`task_type` / `task_status`). Temporal timers are the source of truth; this table is the durable audit record. |
| `interactions` | Completed subagent conversations (voice/SMS/email): transcript, summary, `outcome`, tokens/cost, optional `result_signal_id` closing the loop. |
| `knowledge` | Per-org grounding content: `kind` (`general`\|`booking`\|`hours`\|`services`\|`faq`\|`policy`), `title`, `content`, `metadata`, `is_active`. |

## Views

### `current_consent`

Latest consent decision per `(contact_id, channel)`. `security_invoker`; granted to `service_role` only.

### `contact_timeline`

Unions `signals`, `tasks`, and `interactions` into one chronological feed per contact (used by `GET /contacts/{id}/timeline`):

```sql
select contact_id, kind, id, occurred_at, label, data
from contact_timeline
where contact_id = $1
order by occurred_at;
```

`kind` is `signal` \| `task` \| `interaction`. Also `security_invoker` and service-role only — the dashboard reads it through the API, not direct Supabase queries.

## Triggers and functions

- **`handle_new_user()`** — inserts a `profiles` row whenever a new `auth.users` row appears.
- **`set_updated_at()`** — generic `updated_at` bump on `organizations`, `organization_members`, `profiles`, `contacts`, `contact_state`, `tasks`, `knowledge`.
- **`is_org_member(org uuid)`** / **`is_org_admin(org uuid)`** — `security definer` helpers used by RLS on org-scoped dashboard tables. Must have `EXECUTE` granted to `authenticated` (and usually `service_role`); otherwise queries fail with `permission denied for function is_org_member`.

Org creation (`POST /organizations` in the API) must insert the org with `return=minimal`, then insert the creator as `owner` (also minimal), then `SELECT` the org. Selecting before membership exists fails RLS (`organizations_select_members` → `is_org_member`).

## Row Level Security

| Table | Select | Insert / Update / Delete |
| --- | --- | --- |
| `profiles` | Own row only | Own row only |
| `organizations` | Org members | Insert: authenticated. Update: org admins. Delete: org owner. |
| `organization_members` | Org members | Insert: self as `owner` on a brand-new org, or an existing admin. Update/delete: org admins. |
| `knowledge` | Org members | Org admins |
| `contacts`, `contact_state`, `consent`, `signals`, `tasks`, `interactions` | RLS enabled, **no policies** for anon/authenticated — dashboard reaches them via the API (service role). Agent runtime also uses the service-role key, which bypasses RLS. |

## Indexes worth knowing about

- **`contacts_org_id_idx` / `contacts_email_idx` / `contacts_status_idx`** — org-scoped contact lists and routing.
- **`consent_contact_channel_idx`** — latest consent lookup (`occurred_at desc`).
- **`signals_contact_received_idx`**, **`tasks_contact_idx`**, **`interactions_contact_idx`** — contact timeline reconstruction.
- **`tasks_due_idx`** — partial index on `scheduled_for` where `status = 'scheduled'`.
- **`knowledge_org_id_idx` / `knowledge_org_kind_idx`** — partial indexes on active knowledge rows.
