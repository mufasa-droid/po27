-- Phase 3: Life Domains, Visions, SMART Goals, Milestones, and Tasks
-- All user-owned tables enforce Row Level Security and explicit authenticated grants.

-- 1. life_domains
create table if not exists public.life_domains (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '',
  colour_token text not null default 'slate'
    check (colour_token in ('slate', 'teal', 'sage', 'amber', 'stone', 'indigo')),
  sort_order integer not null default 0,
  archived_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists life_domains_user_sort_idx
  on public.life_domains (user_id, sort_order, created_at);

drop trigger if exists life_domains_set_updated_at on public.life_domains;
create trigger life_domains_set_updated_at
  before update on public.life_domains
  for each row execute function public.set_updated_at();

alter table public.life_domains enable row level security;
alter table public.life_domains force row level security;

create policy "life_domains_select_own" on public.life_domains
  for select to authenticated using (auth.uid() = user_id);
create policy "life_domains_insert_own" on public.life_domains
  for insert to authenticated with check (auth.uid() = user_id);
create policy "life_domains_update_own" on public.life_domains
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "life_domains_delete_own" on public.life_domains
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.life_domains from anon;
grant select, insert, update, delete on public.life_domains to authenticated;

-- 2. visions (reusable multi-year or seasonal programmes)
create table if not exists public.visions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  statement text not null default '',
  start_date date null,
  target_date date null,
  status text not null default 'active'
    check (status in ('draft', 'active', 'paused', 'completed', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (target_date is null or start_date is null or target_date >= start_date)
);

create index if not exists visions_user_status_idx
  on public.visions (user_id, status);

drop trigger if exists visions_set_updated_at on public.visions;
create trigger visions_set_updated_at
  before update on public.visions
  for each row execute function public.set_updated_at();

alter table public.visions enable row level security;
alter table public.visions force row level security;

create policy "visions_select_own" on public.visions
  for select to authenticated using (auth.uid() = user_id);
create policy "visions_insert_own" on public.visions
  for insert to authenticated with check (auth.uid() = user_id);
create policy "visions_update_own" on public.visions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "visions_delete_own" on public.visions
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.visions from anon;
grant select, insert, update, delete on public.visions to authenticated;

-- 3. goals
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  domain_id uuid not null references public.life_domains(id) on delete restrict,
  vision_id uuid null references public.visions(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 140),
  description text not null default '',
  motivation text not null default '',
  specific_outcome text not null default '',
  metric_type text not null default 'milestone'
    check (metric_type in ('boolean', 'count', 'duration', 'quantity', 'milestone', 'qualitative')),
  target_value numeric null check (target_value is null or target_value >= 0),
  current_value numeric null check (current_value is null or current_value >= 0),
  unit text null,
  baseline_value numeric null check (baseline_value is null or baseline_value >= 0),
  start_date date null,
  target_date date null,
  status text not null default 'active'
    check (status in ('draft', 'active', 'paused', 'completed', 'archived')),
  review_cadence text not null default 'weekly'
    check (review_cadence in ('daily', 'weekly', 'monthly', 'quarterly')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (target_date is null or start_date is null or target_date >= start_date)
);

create index if not exists goals_user_status_idx
  on public.goals (user_id, status);
create index if not exists goals_domain_idx
  on public.goals (domain_id);

drop trigger if exists goals_set_updated_at on public.goals;
create trigger goals_set_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

alter table public.goals enable row level security;
alter table public.goals force row level security;

create policy "goals_select_own" on public.goals
  for select to authenticated using (auth.uid() = user_id);
create policy "goals_insert_own" on public.goals
  for insert to authenticated with check (auth.uid() = user_id);
create policy "goals_update_own" on public.goals
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals_delete_own" on public.goals
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.goals from anon;
grant select, insert, update, delete on public.goals to authenticated;

-- 4. milestones
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 140),
  description text not null default '',
  due_date date null,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed', 'skipped')),
  sort_order integer not null default 0,
  completed_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists milestones_goal_sort_idx
  on public.milestones (goal_id, sort_order, created_at);
create index if not exists milestones_user_idx
  on public.milestones (user_id);

drop trigger if exists milestones_set_updated_at on public.milestones;
create trigger milestones_set_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

alter table public.milestones enable row level security;
alter table public.milestones force row level security;

create policy "milestones_select_own" on public.milestones
  for select to authenticated using (auth.uid() = user_id);
create policy "milestones_insert_own" on public.milestones
  for insert to authenticated with check (auth.uid() = user_id);
create policy "milestones_update_own" on public.milestones
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "milestones_delete_own" on public.milestones
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.milestones from anon;
grant select, insert, update, delete on public.milestones to authenticated;

-- 5. tasks (inbox + goal/milestone-linked tasks; parent_task_id prepares for Phase 4 recurrence)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid null references public.goals(id) on delete set null,
  milestone_id uuid null references public.milestones(id) on delete set null,
  parent_task_id uuid null references public.tasks(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 160),
  description text not null default '',
  status text not null default 'inbox'
    check (status in ('inbox', 'planned', 'in_progress', 'completed', 'cancelled')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  estimated_minutes integer null check (estimated_minutes is null or estimated_minutes > 0),
  due_at timestamptz null,
  completed_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists tasks_user_status_idx
  on public.tasks (user_id, status, created_at desc);
create index if not exists tasks_goal_idx
  on public.tasks (goal_id);
create index if not exists tasks_milestone_idx
  on public.tasks (milestone_id);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;
alter table public.tasks force row level security;

create policy "tasks_select_own" on public.tasks
  for select to authenticated using (auth.uid() = user_id);
create policy "tasks_insert_own" on public.tasks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "tasks_update_own" on public.tasks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks_delete_own" on public.tasks
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.tasks from anon;
grant select, insert, update, delete on public.tasks to authenticated;
