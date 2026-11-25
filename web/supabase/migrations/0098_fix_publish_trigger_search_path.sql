-- 0097's trigger function called is_admin() unqualified under
-- `set search_path = ''`, which made every status update on
-- question_sets fail with "function is_admin() does not exist".
-- Schema-qualify the call.
create or replace function enforce_set_publish_approval()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and old.status <> 'published' and not public.is_admin() then
    raise exception 'Only an admin can publish a set. Submit it for review instead.';
  end if;
  return new;
end;
$$;
