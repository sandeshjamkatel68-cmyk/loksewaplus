-- Cap list_my_sessions() at the 25 most recently active — without this,
-- long-lived test/dev accounts accumulate hundreds of stale rows in
-- auth.sessions and the "Linked devices" list becomes unusable.
create or replace function public.list_my_sessions()
returns table (
  id uuid,
  created_at timestamptz,
  updated_at timestamptz,
  user_agent text,
  ip text,
  aal text,
  is_current boolean
)
language sql
security definer
set search_path = auth, public
as $$
  select
    s.id,
    s.created_at,
    s.updated_at,
    s.user_agent,
    s.ip::text,
    s.aal::text,
    s.id = (auth.jwt() ->> 'session_id')::uuid
  from auth.sessions s
  where s.user_id = auth.uid()
  order by s.updated_at desc nulls last
  limit 25;
$$;
