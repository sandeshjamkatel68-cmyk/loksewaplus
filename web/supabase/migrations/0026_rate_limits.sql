-- Two of the four rate limits named in initialplan.md §4/§8 that we can
-- actually enforce server-side: CSV import and room join both write
-- through tables we control. Sign-in/signup go straight from the
-- browser to Supabase Auth's own endpoints and are rate-limited there
-- (Dashboard → Authentication → Rate Limits) — our backend never sees
-- those requests, so there's nothing to enforce here.

-- Called by the client *before* starting a CSV import commit loop, not
-- as a trigger on the final import_jobs insert — a trigger there would
-- let an entire batch of question/option rows get written first and
-- only fail at the very end.
create or replace function check_import_rate_limit()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  select count(*) into v_count
  from public.import_jobs
  where uploaded_by = auth.uid()
    and created_at >= now() - interval '1 hour';

  if v_count >= 10 then
    raise exception 'Import limit reached — up to 10 imports per hour. Try again later.';
  end if;
end;
$$;

grant execute on function check_import_rate_limit() to authenticated;

create or replace function enforce_room_join_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  select count(*) into v_count
  from public.room_participants
  where user_id = new.user_id
    and joined_at >= now() - interval '1 minute';

  if v_count >= 20 then
    raise exception 'Too many room joins — please slow down and try again in a minute.';
  end if;

  return new;
end;
$$;

create trigger room_participants_rate_limit
  before insert on room_participants
  for each row execute function enforce_room_join_rate_limit();
