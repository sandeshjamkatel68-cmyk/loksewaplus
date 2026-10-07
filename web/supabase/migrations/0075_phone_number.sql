-- Extend handle_new_user() (0002_identity.sql, last touched 0015) to
-- also capture the phone number collected on the signup form.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name, dob, phone, preferred_language)
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    nullif(new.raw_user_meta_data ->> 'dob', '')::date,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'ne')
  );
  return new;
end;
$$;

-- Surface phone in the admin Users list (0068_admin_analytics.sql) so
-- staff can see it without opening each profile row individually.
create or replace function admin_users_list(
  p_search text default '',
  p_role text default 'all',
  p_limit int default 50,
  p_offset int default 0
) returns json
language plpgsql security definer stable set search_path = '' as $$
declare
  result json;
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;

  with filtered as (
    select p.*
    from public.profiles p
    where (p_role = 'all' or p.role::text = p_role)
      and (
        coalesce(p_search, '') = ''
        or p.email ilike '%' || p_search || '%'
        or p.first_name ilike '%' || p_search || '%'
        or p.last_name ilike '%' || p_search || '%'
        or p.phone ilike '%' || p_search || '%'
      )
  ),
  page as (
    select * from filtered order by created_at desc limit greatest(p_limit, 1) offset greatest(p_offset, 0)
  )
  select json_build_object(
    'total', (select count(*) from filtered),
    'rows', coalesce((
      select json_agg(row_to_json(r) order by r.created_at desc) from (
        select
          pg.id, pg.email, pg.first_name, pg.last_name, pg.phone, pg.role, pg.status, pg.xp, pg.created_at,
          (select max(e.created_at) from public.login_events e where e.user_id = pg.id) as last_login_at,
          (select count(*) from public.login_events e where e.user_id = pg.id) as login_count,
          (select count(*) from public.attempts a where a.user_id = pg.id and a.status in ('submitted', 'evaluated')) as quizzes_taken,
          (select max(a.started_at) from public.attempts a where a.user_id = pg.id) as last_quiz_at
        from page pg
      ) r
    ), '[]'::json)
  ) into result;

  return result;
end;
$$;
