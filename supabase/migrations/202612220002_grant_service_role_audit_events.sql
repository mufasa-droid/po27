-- Grant the server-only service_role explicit privileges to insert audit events.
-- Authenticated users remain strictly read-only on public.audit_events; anon has no access.

grant usage on schema public to service_role;
grant select, insert on public.audit_events to service_role;
