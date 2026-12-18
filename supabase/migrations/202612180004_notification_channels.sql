-- Phase 7: Notification Channels, Push Subscriptions, and Delivery Outbox Logs
-- WhatsApp remains disabled in application services until separately approved.

-- 1. notification_preferences
create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('in_app', 'web_push', 'email', 'whatsapp')),
  enabled boolean not null default false,
  destination_reference text null,
  quiet_hours_config jsonb not null default '{}'::jsonb,
  consented_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, channel)
);

drop trigger if exists notification_preferences_set_updated_at on public.notification_preferences;
create trigger notification_preferences_set_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

alter table public.notification_preferences enable row level security;
alter table public.notification_preferences force row level security;

create policy "notification_preferences_select_own" on public.notification_preferences
  for select to authenticated using (auth.uid() = user_id);
create policy "notification_preferences_insert_own" on public.notification_preferences
  for insert to authenticated with check (auth.uid() = user_id);
create policy "notification_preferences_update_own" on public.notification_preferences
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notification_preferences_delete_own" on public.notification_preferences
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.notification_preferences from anon;
grant select, insert, update, delete on public.notification_preferences to authenticated;

-- 2. push_subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  p256dh_key text not null,
  auth_key text not null,
  user_agent text null,
  created_at timestamptz not null default timezone('utc', now()),
  last_used_at timestamptz null,
  revoked_at timestamptz null,
  unique (user_id, endpoint)
);

create index if not exists push_subscriptions_user_active_idx
  on public.push_subscriptions (user_id)
  where revoked_at is null;

alter table public.push_subscriptions enable row level security;
alter table public.push_subscriptions force row level security;

create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select to authenticated using (auth.uid() = user_id);
create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert to authenticated with check (auth.uid() = user_id);
create policy "push_subscriptions_update_own" on public.push_subscriptions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- 3. notification_deliveries
create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_id uuid not null references public.notifications(id) on delete cascade,
  channel text not null check (channel in ('in_app', 'web_push', 'email', 'whatsapp')),
  provider_message_id text null,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'delivered', 'failed', 'skipped_quiet_hours', 'opted_out', 'dead_letter')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  next_retry_at timestamptz null,
  last_error_code text null,
  sent_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (notification_id, channel)
);

create index if not exists notification_deliveries_user_created_idx
  on public.notification_deliveries (user_id, created_at desc);

drop trigger if exists notification_deliveries_set_updated_at on public.notification_deliveries;
create trigger notification_deliveries_set_updated_at
  before update on public.notification_deliveries
  for each row execute function public.set_updated_at();

alter table public.notification_deliveries enable row level security;
alter table public.notification_deliveries force row level security;

create policy "notification_deliveries_select_own" on public.notification_deliveries
  for select to authenticated using (auth.uid() = user_id);
create policy "notification_deliveries_insert_own" on public.notification_deliveries
  for insert to authenticated with check (auth.uid() = user_id);
create policy "notification_deliveries_update_own" on public.notification_deliveries
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notification_deliveries_delete_own" on public.notification_deliveries
  for delete to authenticated using (auth.uid() = user_id);

revoke all on public.notification_deliveries from anon;
grant select, insert, update, delete on public.notification_deliveries to authenticated;
