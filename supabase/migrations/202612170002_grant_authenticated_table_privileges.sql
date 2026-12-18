-- Phase 2 fix: Explicit table privileges for the `authenticated` role.
-- RLS policies filter rows, while PostgreSQL GRANTs control table-level access.

grant usage on schema public to authenticated;

revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

revoke all on public.user_preferences from anon;
grant select, insert, update, delete on public.user_preferences to authenticated;

revoke all on public.audit_events from anon;
grant select on public.audit_events to authenticated;
