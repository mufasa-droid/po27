-- Phase 5: Activity Logs and Private Reflections / Reviews
-- Journal content is private by default and excluded from AI context unless opted in.

-- 1. activity_logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid null references public.goals(id) on delete set null,
  task_id uuid null references public.tasks(id) on delete set null,
  activity_type text not null check (char_length(trim(activity_type)) between 1 and 80),
  started_at timestamptz null,
  ended_at timestamptz null,
  duration_minutes integer null check (duration_minutes is null or duration_minutes >= 0),
  quantity numeric null check (quantity is null or quantity >= 0),
  unit text null,
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  check (ended_at is null or started_at is null or ended_at >= started_at)
);

create index if not exists activity_logs_user_created_idx
  on public.activity_logs (user_id, created_at desc);

alter table public.activity_logs enable row level security;
alter table public.activity_logs force row level security;

create policy "activity_logs_select_own" on public.activity_logs
  for select to authenticated using (auth.uid() = user_id);
create policy "activity_logs_insert_own" on public.activity_logs
  for insert to authenticated with check (auth.uid() = user_id);
create policy "activity_logs_update_own" on public.activity_logs
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "activity_logs_delete_own" on public.activity_logs
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.activity_logs from anon;
grant select, insert, update, delete on public.activity_logs to authenticated;

-- 2. reflections (daily reflection, weekly/monthly/quarterly reviews, freeform journal)
create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reflection_type text not null default 'daily'
    check (reflection_type in ('daily', 'weekly', 'monthly', 'quarterly', 'freeform')),
  period_start date not null,
  period_end date not null,
  content text not null check (char_length(trim(content)) >= 1),
  mood integer null check (mood is null or (mood >= 1 and mood <= 5)),
  energy integer null check (energy is null or (energy >= 1 and energy <= 5)),
  ai_context_allowed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (period_end >= period_start)
);

create index if not exists reflections_user_period_idx
  on public.reflections (user_id, period_start desc, created_at desc);

drop trigger if exists reflections_set_updated_at on public.reflections;
create trigger reflections_set_updated_at
  before update on public.reflections
  for each row execute function public.set_updated_at();

alter table public.reflections enable row level security;
alter table public.reflections force row level security;

create policy "reflections_select_own" on public.reflections
  for select to authenticated using (auth.uid() = user_id);
create policy "reflections_insert_own" on public.reflections
  for insert to authenticated with check (auth.uid() = user_id);
create policy "reflections_update_own" on public.reflections
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reflections_delete_own" on public.reflections
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.reflections from anon;
grant select, insert, update, delete on public.reflections to authenticated;
