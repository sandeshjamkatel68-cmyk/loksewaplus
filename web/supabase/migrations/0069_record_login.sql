-- Called by the app once per browser session. Server-side dedupe (30 min)
-- so reloads, extra tabs, and token refreshes don't inflate login counts.
create or replace function record_login(p_user_agent text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    return;
  end if;
  if exists (
    select 1 from public.login_events
    where user_id = auth.uid() and created_at > now() - interval '30 minutes'
  ) then
    return;
  end if;
  insert into public.login_events (user_id, user_agent) values (auth.uid(), left(p_user_agent, 300));
end;
$$;
grant execute on function record_login(text) to authenticated;
