-- live_class_joins' own RLS (0073) only lets a student see their own
-- join row (or staff see all) - there was no way for the list page to
-- show "N joined" as social proof without leaking who joined to every
-- other student. A security definer function returning just a count
-- per class is safe to expose: no user_id, no PII, just a number.
create or replace function get_live_class_join_counts(p_class_ids uuid[])
returns table (live_class_id uuid, join_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select live_class_id, count(*)::bigint as join_count
  from public.live_class_joins
  where live_class_id = any(p_class_ids)
  group by live_class_id;
$$;

revoke all on function get_live_class_join_counts(uuid[]) from public, anon;
grant execute on function get_live_class_join_counts(uuid[]) to authenticated;
