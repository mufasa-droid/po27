-- Phase 6: AI Coach Recommendations, Events, and Usage Metadata
-- All user-owned tables enforce Row Level Security and explicit authenticated grants.
-- Note: ai_usage_logs never stores raw prompts or private journal content.

-- 1. recommendations
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null default 'general'
    check (category in ('planning', 'habit', 'goal', 'review', 'general')),
  title text not null check (char_length(trim(title)) between 1 and 160),
  explanation text not null,
  evidence jsonb not null default '[]'::jsonb,
  assumptions jsonb not null default '[]'::jsonb,
  confidence_label text not null default 'medium'
    check (confidence_label in ('low', 'medium', 'high')),
  proposed_action jsonb not null default '{"type":"none"}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'dismissed', 'expired')),
  model_provider text not null,
  model_name text not null,
  prompt_version text not null,
  created_at timestamptz not null default timezone('utc', now()),
  decided_at timestamptz null
);

create index if not exists recommendations_user_status_idx
  on public.recommendations (user_id, status, created_at desc);

alter table public.recommendations enable row level security;
alter table public.recommendations force row level security;

create policy "recommendations_select_own" on public.recommendations
  for select to authenticated using (auth.uid() = user_id);
create policy "recommendations_insert_own" on public.recommendations
  for insert to authenticated with check (auth.uid() = user_id);
create policy "recommendations_update_own" on public.recommendations
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "recommendations_delete_own" on public.recommendations
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.recommendations from anon;
grant select, insert, update, delete on public.recommendations to authenticated;

-- 2. recommendation_events
create table if not exists public.recommendation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recommendation_id uuid not null references public.recommendations(id) on delete cascade,
  event_type text not null
    check (event_type in ('generated', 'accepted', 'edited_and_accepted', 'dismissed')),
  event_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists recommendation_events_rec_idx
  on public.recommendation_events (recommendation_id, created_at desc);

alter table public.recommendation_events enable row level security;
alter table public.recommendation_events force row level security;

create policy "recommendation_events_select_own" on public.recommendation_events
  for select to authenticated using (auth.uid() = user_id);
create policy "recommendation_events_insert_own" on public.recommendation_events
  for insert to authenticated with check (auth.uid() = user_id);

revoke all on public.recommendation_events from anon;
grant select, insert on public.recommendation_events to authenticated;

-- 3. ai_usage_logs (token/latency/status metadata only; no sensitive payloads)
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('on_demand', 'weekly')),
  model_provider text not null,
  model_name text not null,
  prompt_version text not null,
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  latency_ms integer not null default 0 check (latency_ms >= 0),
  status text not null check (status in ('success', 'validation_failed', 'rate_limited', 'provider_error')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists ai_usage_logs_user_created_idx
  on public.ai_usage_logs (user_id, created_at desc);

alter table public.ai_usage_logs enable row level security;
alter table public.ai_usage_logs force row level security;

create policy "ai_usage_logs_select_own" on public.ai_usage_logs
  for select to authenticated using (auth.uid() = user_id);
create policy "ai_usage_logs_insert_own" on public.ai_usage_logs
  for insert to authenticated with check (auth.uid() = user_id);

revoke all on public.ai_usage_logs from anon;
grant select, insert on public.ai_usage_logs to authenticated;
