-- "Linked devices" (WhatsApp-style): list and revoke your own active
-- sessions. auth.sessions is GoTrue's own session table (not exposed
-- via the public REST API), so these SECURITY DEFINER functions are
-- the supported way to read/act on it, scoped to auth.uid() only —
-- never another user's sessions.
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
  order by s.updated_at desc nulls last;
$$;

create or replace function public.revoke_my_session(target_session_id uuid)
returns void
language sql
security definer
set search_path = auth, public
as $$
  delete from auth.sessions
  where id = target_session_id
    and user_id = auth.uid()
    and id != (auth.jwt() ->> 'session_id')::uuid;
$$;

grant execute on function public.list_my_sessions() to authenticated;
grant execute on function public.revoke_my_session(uuid) to authenticated;
