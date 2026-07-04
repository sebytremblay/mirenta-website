-- ============================================================
-- Mirenta — Database Schema
-- Run this in the Supabase SQL editor
-- ============================================================


-- ============================================================
-- TABLES
-- ============================================================

-- Clinic staff / internal users
create table profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  full_name             text,
  avatar_url            text,
  onboarding_completed  boolean default false,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

-- A clinic (or clinic group)
create table organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text unique not null,
  website_url text,
  phone       text,                      -- clinic's main line
  timezone    text not null default 'America/Los_Angeles',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create table organization_members (
  org_id      uuid references organizations(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete cascade,
  role        text not null default 'member', -- 'owner' | 'admin' | 'member'
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  primary key (org_id, user_id)
);

-- Clinic-specific knowledge the agent draws on
-- (hours, parking, pricing, policies, FAQ answers)
create table knowledge (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  name        text not null,
  content     text not null,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- A pet owner on a clinic's recall list
create table contacts (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  first_name    text,
  last_name     text,
  email         text,
  phone         text,                    -- E.164, e.g. +14155551234
  first_seen_at timestamptz,             -- from the clinic's PMS export
  last_seen_at  timestamptz,             -- last visit / last touch
  opted_out_at  timestamptz,             -- TCPA: set once, agent goes silent
  created_at    timestamptz default now(),
  updated_at    timestamptz default now(),
  unique (org_id, phone)
);

-- The session parent: one outreach campaign / logical window of
-- interaction with a pet owner. If a patient reactivates and lapses
-- again a year later, open a new conversation.
create table conversations (
  id                       uuid primary key default gen_random_uuid(),
  org_id                   uuid not null references organizations(id) on delete cascade,
  contact_id               uuid not null references contacts(id) on delete cascade,
  goal                     text,        -- e.g. 'annual_exam_recall'
  status                   text not null default 'active'
    check (status in ('active','paused','booked','opted_out','handed_off','stale')),
  last_channel             text
    check (last_channel in ('sms','voice')),
  next_scheduled_action_at timestamptz, -- when the follow-up timer fires
  created_at               timestamptz default now(),
  updated_at               timestamptz default now()
);

-- The SMS log
create table messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references conversations(id) on delete cascade,
  sender_type      text not null check (sender_type in ('agent','contact')),
  body             text not null,
  status           text,               -- provider delivery status: sent | delivered | failed
  provider_id      text,               -- Twilio SID etc., for webhook reconciliation
  created_at       timestamptz default now()
);

-- The voice logs: call-level metadata...
create table call_sessions (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references conversations(id) on delete cascade,
  direction        text not null check (direction in ('inbound','outbound')),
  duration_seconds int,
  recording_url    text,
  provider_id      text,
  created_at       timestamptz default now()
);

-- ...and per-turn utterances, so the agent can replay the dialogue
create table call_transcripts (
  id               uuid primary key default gen_random_uuid(),
  call_session_id  uuid not null references call_sessions(id) on delete cascade,
  speaker          text not null check (speaker in ('agent','contact')),
  utterance        text not null,
  turn_index       int not null,       -- explicit ordering; timestamps can tie
  created_at       timestamptz default now(),
  unique (call_session_id, turn_index)
);

-- The billable outcome. 'kept' is the event you invoice on.
create table appointments (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references organizations(id) on delete cascade,
  conversation_id  uuid references conversations(id) on delete set null,
  contact_id       uuid not null references contacts(id) on delete cascade,
  starts_at        timestamptz not null,
  status           text not null default 'booked'
    check (status in ('booked','kept','no_show','cancelled','rescheduled')),
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);


-- ============================================================
-- UNIFIED TIMELINE VIEW
-- ============================================================
-- One chronological feed across both channels, for assembling
-- LLM context when the agent wakes.

create view conversation_timeline as
  with (security_invoker = true)
as
select
  m.conversation_id,
  'sms'          as channel,
  m.sender_type  as speaker,
  m.body         as content,
  m.created_at   as occurred_at
from messages m
union all
select
  cs.conversation_id,
  'voice'        as channel,
  ct.speaker,
  ct.utterance   as content,
  ct.created_at  as occurred_at
from call_transcripts ct
join call_sessions cs on cs.id = ct.call_session_id;

-- Usage:
--   select * from conversation_timeline
--   where conversation_id = $1
--   order by occurred_at;


-- ============================================================
-- AUTO-CREATE PROFILE ON SIGN UP
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ============================================================
-- AUTO-UPDATE updated_at
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on profiles
  for each row execute procedure public.set_updated_at();

create trigger set_organizations_updated_at
  before update on organizations
  for each row execute procedure public.set_updated_at();

create trigger set_organization_members_updated_at
  before update on organization_members
  for each row execute procedure public.set_updated_at();

create trigger set_knowledge_updated_at
  before update on knowledge
  for each row execute procedure public.set_updated_at();

create trigger set_contacts_updated_at
  before update on contacts
  for each row execute procedure public.set_updated_at();

create trigger set_conversations_updated_at
  before update on conversations
  for each row execute procedure public.set_updated_at();

create trigger set_appointments_updated_at
  before update on appointments
  for each row execute procedure public.set_updated_at();


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
-- Clinic users read their org's data through the dashboard.
-- The agent runtime writes via the service role key, which
-- bypasses RLS — so no insert policies are needed for
-- conversations / messages / calls.

alter table profiles             enable row level security;
alter table organizations        enable row level security;
alter table organization_members enable row level security;
alter table knowledge            enable row level security;
alter table contacts             enable row level security;
alter table conversations        enable row level security;
alter table messages             enable row level security;
alter table call_sessions        enable row level security;
alter table call_transcripts     enable row level security;
alter table appointments         enable row level security;

-- Helper: is the current user a member of a given org?
create or replace function public.is_org_member(org uuid)
returns boolean
language sql security definer set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members
    where org_id = org and user_id = auth.uid()
  );
$$;

-- Helper: is the current user an owner or admin of a given org?
create or replace function public.is_org_admin(org uuid)
returns boolean
language sql security definer set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members
    where org_id = org
      and user_id = auth.uid()
      and role in ('owner', 'admin')
  );
$$;

-- profiles
create policy "users can view own profile"
  on profiles for select using (id = auth.uid());

create policy "users can update own profile"
  on profiles for update using (id = auth.uid());

-- organizations
create policy "authenticated users can create orgs"
  on organizations for insert
  with check (auth.uid() is not null);

create policy "org members can view org"
  on organizations for select using (public.is_org_member(id));

create policy "org admins can update org"
  on organizations for update using (public.is_org_admin(id));

create policy "org owners can delete org"
  on organizations for delete using (
    exists (
      select 1 from organization_members
      where org_id = id and user_id = auth.uid() and role = 'owner'
    )
  );

-- organization_members
create policy "org members can view members"
  on organization_members for select using (public.is_org_member(org_id));

create policy "users can add themselves as owner to a new org"
  on organization_members for insert
  with check (
    user_id = auth.uid()
    and role = 'owner'
    and not exists (
      select 1 from organization_members om
      where om.org_id = organization_members.org_id
    )
  );

create policy "org admins can add members"
  on organization_members for insert with check (public.is_org_admin(org_id));

create policy "org admins can remove members"
  on organization_members for delete using (public.is_org_admin(org_id));

-- knowledge: members read, admins manage
create policy "org members can view knowledge"
  on knowledge for select using (public.is_org_member(org_id));

create policy "org admins can insert knowledge"
  on knowledge for insert with check (public.is_org_admin(org_id));

create policy "org admins can update knowledge"
  on knowledge for update using (public.is_org_admin(org_id));

create policy "org admins can delete knowledge"
  on knowledge for delete using (public.is_org_admin(org_id));

-- contacts: members read, admins manage (recall list uploads)
create policy "org members can view contacts"
  on contacts for select using (public.is_org_member(org_id));

create policy "org admins can insert contacts"
  on contacts for insert with check (public.is_org_admin(org_id));

create policy "org admins can update contacts"
  on contacts for update using (public.is_org_admin(org_id));

create policy "org admins can delete contacts"
  on contacts for delete using (public.is_org_admin(org_id));

-- conversations / messages / calls / appointments: dashboard read-only
create policy "org members can view conversations"
  on conversations for select using (public.is_org_member(org_id));

create policy "org members can view messages"
  on messages for select using (
    exists (
      select 1 from conversations c
      where c.id = conversation_id and public.is_org_member(c.org_id)
    )
  );

create policy "org members can view call sessions"
  on call_sessions for select using (
    exists (
      select 1 from conversations c
      where c.id = conversation_id and public.is_org_member(c.org_id)
    )
  );

create policy "org members can view call transcripts"
  on call_transcripts for select using (
    exists (
      select 1 from call_sessions cs
      join conversations c on c.id = cs.conversation_id
      where cs.id = call_session_id and public.is_org_member(c.org_id)
    )
  );

create policy "org members can view appointments"
  on appointments for select using (public.is_org_member(org_id));


-- ============================================================
-- INDEXES
-- ============================================================

-- Timeline reconstruction per conversation
create index messages_convo_time      on messages (conversation_id, created_at);
create index call_sessions_convo_time on call_sessions (conversation_id, created_at);
create index call_transcripts_session on call_transcripts (call_session_id, turn_index);

-- The timer loop: which conversations are due for action?
create index conversations_next_action
  on conversations (next_scheduled_action_at)
  where status = 'active' and next_scheduled_action_at is not null;

-- Inbound routing: text/call arrives, find the contact by phone
create index contacts_phone on contacts (phone);

-- Dashboard lists
create index contacts_org          on contacts (org_id);
create index knowledge_org         on knowledge (org_id);
create index conversations_org     on conversations (org_id, status);
create index conversations_contact on conversations (contact_id);
create index appointments_org      on appointments (org_id, starts_at);
create index appointments_convo    on appointments (conversation_id);

-- One active campaign per contact at a time.
-- Drop this if you later want overlapping campaigns.
create unique index one_active_conversation_per_contact
  on conversations (contact_id)
  where status = 'active';