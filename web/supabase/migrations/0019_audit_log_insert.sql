-- audit_logs had select-only RLS (0012) on the assumption inserts would
-- come from a service-role key. That key was deliberately never wired
-- (still a manual TODO — see lib/supabase/admin.ts). Admin screens need
-- to write their own audit trail directly, so add a narrow insert policy:
-- only admins, and only as themselves (actor_id must be the caller).
create policy audit_logs_insert on audit_logs for insert
  with check (is_admin() and actor_id = auth.uid());
