-- Phase 2: Initial Authentication, Profiles, Preferences, and Append-Only Audit Events
-- Multi-user-ready from the first migration with Row Level Security on every user-owned table.

create extension if not exists pgcrypto;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  timezone text not null default 'Africa/Lagos',
  locale text not null default 'en',
  week_starts_on text not null default 'monday'
    check (week_starts_on in ('monday', 'sunday', 'saturday')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles_delete_own"
  on public.profiles
  for delete
  to authenticated
  using (auth.uid() = id);

-- 2. user_preferences
create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  planning_day_start time not null default '06:00',
  planning_day_end time not null default '22:00',
  quiet_hours_start time not null default '22:00',
  quiet_hours_end time not null default '06:00',
  preferred_reminder_channels jsonb not null default '["in_app"]'::jsonb,
  ai_enabled boolean not null default false,
  ai_context_preferences jsonb not null default '{"include_reflections": false}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;
alter table public.user_preferences force row level security;

create policy "user_preferences_select_own"
  on public.user_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "user_preferences_insert_own"
  on public.user_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "user_preferences_update_own"
  on public.user_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "user_preferences_delete_own"
  on public.user_preferences
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. audit_events (append-only for users; inserts come from trusted server/service role)
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_type text not null check (actor_type in ('user', 'system', 'ai_approved_action')),
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists audit_events_user_created_idx
  on public.audit_events (user_id, created_at desc);

alter table public.audit_events enable row level security;
alter table public.audit_events force row level security;

-- Authenticated users can only read their own audit trail; no client INSERT/UPDATE/DELETE policies.
create policy "audit_events_select_own"
  on public.audit_events
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Table-level privileges (RLS policies still enforce row ownership)
grant usage on schema public to authenticated;

revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

revoke all on public.user_preferences from anon;
grant select, insert, update, delete on public.user_preferences to authenticated;

revoke all on public.audit_events from anon;
grant select on public.audit_events to authenticated;

-- 4. Automatic profile & preference provisioning when a user is created in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
