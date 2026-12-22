-- Scope notifications.deduplication_key uniqueness per user instead of globally
-- so distinct users cannot collide or leak deduplication keys across accounts.

alter table public.notifications
  drop constraint if exists notifications_deduplication_key_key;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'notifications_user_deduplication_key_unique'
  ) then
    alter table public.notifications
      add constraint notifications_user_deduplication_key_unique
      unique (user_id, deduplication_key);
  end if;
end $$;
