-- ============================================================
-- Prompt Place — Database Schema
-- Run this in the Supabase SQL editor
-- ============================================================


-- ============================================================
-- TABLES
-- ============================================================

create table profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  full_name             text,
  avatar_url            text,
  onboarding_completed  boolean default false,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

create table organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text unique not null,
  website_url text,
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


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table profiles             enable row level security;
alter table organizations        enable row level security;
alter table organization_members enable row level security;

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

-- profiles: users can read and update only their own
create policy "users can view own profile"
  on profiles for select using (id = auth.uid());

create policy "users can update own profile"
  on profiles for update using (id = auth.uid());

-- organizations: any signed-in user can create, members can read, admins can update, owners can delete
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

-- organization_members: members can view, admins can insert/delete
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


-- ============================================================
-- INDEXES
-- ============================================================

