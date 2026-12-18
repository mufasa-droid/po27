-- Phase 4: Planner Time Blocks, Recurring Tasks, Habit Engine, and In-App Notifications
-- All user-owned tables enforce Row Level Security and explicit authenticated grants.

-- 1. Extend tasks for time blocks and recurring task occurrences
alter table public.tasks
  add column if not exists scheduled_start_at timestamptz null,
  add column if not exists scheduled_end_at timestamptz null,
  add column if not exists recurrence_rule jsonb null,
  add column if not exists occurrence_date date null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'tasks_schedule_range_check'
  ) then
    alter table public.tasks
      add constraint tasks_schedule_range_check
      check (
        scheduled_end_at is null
        or scheduled_start_at is null
        or scheduled_end_at > scheduled_start_at
      );
  end if;
end $$;

create index if not exists tasks_user_scheduled_idx
  on public.tasks (user_id, scheduled_start_at)
  where scheduled_start_at is not null;

create unique index if not exists tasks_parent_occurrence_unique_idx
  on public.tasks (parent_task_id, occurrence_date)
  where parent_task_id is not null and occurrence_date is not null;

-- 2. habits
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid null references public.goals(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 140),
  description text not null default '',
  cadence_type text not null default 'daily'
    check (cadence_type in ('daily', 'selected_days', 'times_per_week', 'custom')),
  cadence_config jsonb not null default '{}'::jsonb,
  target_per_period integer not null default 1 check (target_per_period >= 1),
  unit text null,
  active_from date not null default current_date,
  active_until date null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (active_until is null or active_until >= active_from)
);

create index if not exists habits_user_active_idx
  on public.habits (user_id, active_from);

drop trigger if exists habits_set_updated_at on public.habits;
create trigger habits_set_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

alter table public.habits enable row level security;
alter table public.habits force row level security;

create policy "habits_select_own" on public.habits
  for select to authenticated using (auth.uid() = user_id);
create policy "habits_insert_own" on public.habits
  for insert to authenticated with check (auth.uid() = user_id);
create policy "habits_update_own" on public.habits
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "habits_delete_own" on public.habits
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.habits from anon;
grant select, insert, update, delete on public.habits to authenticated;

-- 3. habit_occurrences
create table if not exists public.habit_occurrences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  occurrence_key text not null,
  scheduled_for date not null,
  status text not null default 'completed'
    check (status in ('completed', 'partial', 'skipped', 'not_applicable')),
  value numeric null check (value is null or value >= 0),
  note text null,
  completed_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (habit_id, occurrence_key)
);

create index if not exists habit_occurrences_user_date_idx
  on public.habit_occurrences (user_id, scheduled_for desc);

drop trigger if exists habit_occurrences_set_updated_at on public.habit_occurrences;
create trigger habit_occurrences_set_updated_at
  before update on public.habit_occurrences
  for each row execute function public.set_updated_at();

alter table public.habit_occurrences enable row level security;
alter table public.habit_occurrences force row level security;

create policy "habit_occurrences_select_own" on public.habit_occurrences
  for select to authenticated using (auth.uid() = user_id);
create policy "habit_occurrences_insert_own" on public.habit_occurrences
  for insert to authenticated with check (auth.uid() = user_id);
create policy "habit_occurrences_update_own" on public.habit_occurrences
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "habit_occurrences_delete_own" on public.habit_occurrences
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.habit_occurrences from anon;
grant select, insert, update, delete on public.habit_occurrences to authenticated;

-- 4. notifications (in-app reminder centre)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null check (char_length(trim(title)) between 1 and 160),
  body text not null default '',
  payload jsonb not null default '{}'::jsonb,
  scheduled_at timestamptz not null default timezone('utc', now()),
  sent_at timestamptz null,
  read_at timestamptz null,
  status text not null default 'sent'
    check (status in ('pending', 'queued', 'sent', 'failed', 'cancelled')),
  deduplication_key text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;
alter table public.notifications force row level security;

create policy "notifications_select_own" on public.notifications
  for select to authenticated using (auth.uid() = user_id);
create policy "notifications_insert_own" on public.notifications
  for insert to authenticated with check (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notifications_delete_own" on public.notifications
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.notifications from anon;
grant select, insert, update, delete on public.notifications to authenticated;
