-- ============================================================
-- Mirenta — Database Schema
-- Source of truth for Supabase. Mirrors backend migrations
-- 0001–0006 + 0009. Run top-to-bottom in the SQL editor, or
-- apply the numbered migrations from the agent runtime repo.
-- ============================================================

-- ---------------------------------------------------------------------------
-- 0001_organizations.sql
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;   -- gen_random_uuid()

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  website_url text,
  phone       text,
  timezone    text not null default 'America/Los_Angeles',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger organizations_set_updated_at
  before update on organizations
  for each row execute function set_updated_at();

create type org_member_role as enum ('owner', 'admin', 'member');

create table organization_members (
  org_id     uuid not null references organizations (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       org_member_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create trigger organization_members_set_updated_at
  before update on organization_members
  for each row execute function set_updated_at();

create or replace function is_org_member(org uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from organization_members
    where org_id = org and user_id = auth.uid()
  );
$$;

create or replace function is_org_admin(org uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from organization_members
    where org_id = org and user_id = auth.uid() and role in ('owner', 'admin')
  );
$$;

-- RLS policies call these as the table owner role (authenticated / anon).
-- Without EXECUTE, every org-scoped query fails with:
--   permission denied for function is_org_member
grant execute on function is_org_member(uuid) to authenticated, service_role;
grant execute on function is_org_admin(uuid) to authenticated, service_role;

alter table organizations        enable row level security;
alter table organization_members enable row level security;

create policy "organizations_select_members"
  on organizations for select
  using (is_org_member(id));

create policy "organizations_insert_authenticated"
  on organizations for insert
  to authenticated
  with check (true);

-- Org creation ordering is owned by the Mirenta API (POST /organizations):
-- insert org (return=minimal) → insert owner membership (minimal) → select org.
-- Do not add an AFTER INSERT trigger that also inserts membership — that
-- duplicates the API step and hits the (org_id, user_id) primary key.

create policy "organizations_update_admins"
  on organizations for update
  using (is_org_admin(id))
  with check (is_org_admin(id));

create policy "organizations_delete_owners"
  on organizations for delete
  using (
    exists (
      select 1 from organization_members m
      where m.org_id = organizations.id
        and m.user_id = auth.uid()
        and m.role = 'owner'
    )
  );

create policy "organization_members_select_members"
  on organization_members for select
  using (is_org_member(org_id));

create policy "organization_members_insert_first_owner_or_admin"
  on organization_members for insert
  with check (
    (
      user_id = auth.uid()
      and role = 'owner'
      and not exists (
        select 1 from organization_members m where m.org_id = org_id
      )
    )
    or is_org_admin(org_id)
  );

create policy "organization_members_update_admins"
  on organization_members for update
  using (is_org_admin(org_id))
  with check (is_org_admin(org_id));

create policy "organization_members_delete_admins"
  on organization_members for delete
  using (is_org_admin(org_id));

-- ---------------------------------------------------------------------------
-- 0002_profiles.sql
-- ---------------------------------------------------------------------------

create table profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  full_name            text,
  avatar_url           text,
  onboarding_completed boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

alter table profiles enable row level security;

create policy "profiles_select_own"
  on profiles for select
  using (id = auth.uid());

create policy "profiles_update_own"
  on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- 0003_contacts.sql
-- ---------------------------------------------------------------------------

create extension if not exists citext;

create type channel as enum ('sms', 'email', 'voice', 'webhook', 'portal');

create type contact_status as enum ('active', 'paused', 'archived', 'dnc');

create table contacts (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references organizations (id) on delete cascade,
  external_id  text,
  first_name   text,
  last_name    text,
  phone        text,
  email        citext,
  timezone     text not null default 'America/Los_Angeles',
  status       contact_status not null default 'active',
  attributes   jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (org_id, external_id),
  unique (org_id, phone)
);

create index contacts_org_id_idx    on contacts (org_id);
create index contacts_email_idx     on contacts (org_id, email);
create index contacts_status_idx    on contacts (org_id, status);

create trigger contacts_set_updated_at
  before update on contacts
  for each row execute function set_updated_at();

create table contact_state (
  contact_id            uuid primary key references contacts (id) on delete cascade,
  org_id                uuid not null references organizations (id) on delete cascade,
  current_state         text not null default 'new',
  goal                  text,
  temporal_workflow_id  text,
  last_contacted_at     timestamptz,
  contact_attempts      integer not null default 0,
  attempts_window_start timestamptz,
  next_task_at          timestamptz,
  memory_summary        text,
  data                  jsonb not null default '{}'::jsonb,
  updated_at            timestamptz not null default now()
);

create index contact_state_org_id_idx on contact_state (org_id);

create trigger contact_state_set_updated_at
  before update on contact_state
  for each row execute function set_updated_at();

create table consent (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations (id) on delete cascade,
  contact_id  uuid not null references contacts (id) on delete cascade,
  channel     channel not null,
  granted     boolean not null,
  source      text not null,
  note        text,
  occurred_at timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

create index consent_org_id_idx on consent (org_id);
create index consent_contact_channel_idx
  on consent (contact_id, channel, occurred_at desc);

create view current_consent
with (security_invoker = true) as
select distinct on (contact_id, channel)
  contact_id,
  channel,
  granted,
  source,
  occurred_at
from consent
order by contact_id, channel, occurred_at desc;

revoke all on current_consent from anon, authenticated, public;
grant select on current_consent to service_role;

alter table contacts      enable row level security;
alter table contact_state enable row level security;
alter table consent       enable row level security;

-- ---------------------------------------------------------------------------
-- 0004_signals.sql
-- ---------------------------------------------------------------------------

create type signal_type as enum (
  'webhook',
  'inbound_call',
  'inbound_sms',
  'inbound_email',
  'portal_event',
  'interaction_result',
  'manual'
);

create type signal_status as enum ('received', 'delivered', 'processed', 'ignored', 'failed');

create table signals (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations (id) on delete cascade,
  contact_id    uuid references contacts (id) on delete cascade,
  type          signal_type not null,
  channel       channel,
  source        text,
  dedup_key     text unique,
  payload       jsonb not null default '{}'::jsonb,
  raw_payload   jsonb,
  status        signal_status not null default 'received',
  error         text,
  received_at   timestamptz not null default now(),
  delivered_at  timestamptz,
  processed_at  timestamptz
);

create index signals_org_id_idx           on signals (org_id);
create index signals_contact_received_idx on signals (contact_id, received_at desc);
create index signals_status_idx           on signals (status) where status in ('received', 'failed');
create index signals_type_idx             on signals (type);
create index signals_payload_gin          on signals using gin (payload jsonb_path_ops);

alter table signals enable row level security;

-- ---------------------------------------------------------------------------
-- 0005_tasks.sql
-- ---------------------------------------------------------------------------

create type task_type as enum ('call', 'sms', 'email', 'webhook', 'api_call');

create type task_status as enum (
  'scheduled',
  'running',
  'completed',
  'failed',
  'canceled',
  'skipped_guardrail'
);

create table tasks (
  id                   uuid primary key default gen_random_uuid(),
  org_id               uuid not null references organizations (id) on delete cascade,
  contact_id           uuid not null references contacts (id) on delete cascade,
  caused_by_signal_id  uuid references signals (id) on delete set null,
  type                 task_type not null,
  status               task_status not null default 'scheduled',
  idempotency_key      text not null unique,
  scheduled_for        timestamptz not null,
  payload              jsonb not null default '{}'::jsonb,
  guardrail_result     jsonb,
  attempts             integer not null default 0,
  max_attempts         integer not null default 3,
  temporal_workflow_id text,
  temporal_run_id      text,
  error                text,
  started_at           timestamptz,
  completed_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index tasks_org_id_idx     on tasks (org_id);
create index tasks_contact_idx    on tasks (contact_id, created_at desc);
create index tasks_due_idx        on tasks (scheduled_for) where status = 'scheduled';
create index tasks_status_idx     on tasks (status);
create index tasks_signal_idx     on tasks (caused_by_signal_id);

create trigger tasks_set_updated_at
  before update on tasks
  for each row execute function set_updated_at();

alter table tasks enable row level security;

-- ---------------------------------------------------------------------------
-- 0006_interactions.sql
-- ---------------------------------------------------------------------------

create type interaction_direction as enum ('outbound', 'inbound');

create type interaction_outcome as enum (
  'goal_achieved',
  'progressed',
  'no_answer',
  'voicemail',
  'declined',
  'opt_out',
  'handoff_human',
  'error'
);

create table interactions (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references organizations (id) on delete cascade,
  contact_id        uuid not null references contacts (id) on delete cascade,
  task_id           uuid references tasks (id) on delete set null,
  channel           channel not null,
  direction         interaction_direction not null,
  agent_graph       text,
  transcript        jsonb not null default '[]'::jsonb,
  summary           text,
  outcome           interaction_outcome,
  outcome_data      jsonb not null default '{}'::jsonb,
  guardrail_flags   jsonb not null default '[]'::jsonb,
  provider_ref      text,
  recording_url     text,
  input_tokens      integer,
  output_tokens     integer,
  cost_usd          numeric(10, 6),
  result_signal_id  uuid references signals (id) on delete set null,
  started_at        timestamptz not null default now(),
  ended_at          timestamptz,
  created_at        timestamptz not null default now()
);

create index interactions_org_id_idx   on interactions (org_id);
create index interactions_contact_idx  on interactions (contact_id, started_at desc);
create index interactions_task_idx     on interactions (task_id);
create index interactions_outcome_idx  on interactions (outcome);
create index interactions_channel_idx  on interactions (channel);

alter table interactions enable row level security;

create view contact_timeline
with (security_invoker = true) as
select contact_id, 'signal' as kind, id, received_at as occurred_at,
       type::text as label, payload as data
from signals
where contact_id is not null
union all
select contact_id, 'task', id, coalesce(completed_at, scheduled_for),
       type::text || ':' || status::text, payload
from tasks
union all
select contact_id, 'interaction', id, started_at,
       channel::text || ':' || coalesce(outcome::text, 'in_progress'),
       jsonb_build_object('summary', summary, 'outcome_data', outcome_data)
from interactions;

revoke all on contact_timeline from anon, authenticated, public;
grant select on contact_timeline to service_role;

-- ---------------------------------------------------------------------------
-- 0009_knowledge.sql
-- ---------------------------------------------------------------------------

create type knowledge_kind as enum (
  'general',
  'booking',
  'hours',
  'services',
  'faq',
  'policy'
);

create table knowledge (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations (id) on delete cascade,
  kind        knowledge_kind not null default 'general',
  title       text not null,
  content     text not null,
  metadata    jsonb not null default '{}'::jsonb,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index knowledge_org_id_idx
  on knowledge (org_id)
  where is_active;

create index knowledge_org_kind_idx
  on knowledge (org_id, kind)
  where is_active;

create trigger knowledge_set_updated_at
  before update on knowledge
  for each row execute function set_updated_at();

alter table knowledge enable row level security;

create policy "knowledge_select_members"
  on knowledge for select
  using (is_org_member(org_id));

create policy "knowledge_insert_admins"
  on knowledge for insert
  with check (is_org_admin(org_id));

create policy "knowledge_update_admins"
  on knowledge for update
  using (is_org_admin(org_id))
  with check (is_org_admin(org_id));

create policy "knowledge_delete_admins"
  on knowledge for delete
  using (is_org_admin(org_id));
