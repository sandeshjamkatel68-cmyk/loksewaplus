-- The Student Focus list only showed name/email/major/minor — add the
-- same full profile fields admin_users_list already exposes (phone,
-- role, status, xp, login/quiz counts) so a row can open a full detail
-- view instead of just a name.
create or replace function admin_student_focus_list(
  p_search text default '',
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
    where p.major_category_id is not null
      and (
        coalesce(p_search, '') = ''
        or p.email ilike '%' || p_search || '%'
        or p.first_name ilike '%' || p_search || '%'
        or p.last_name ilike '%' || p_search || '%'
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
          mc.name_en as major_name,
          coalesce((
            select json_agg(c.name_en order by c.name_en)
            from public.categories c
            where c.id = any(pg.minor_category_ids)
          ), '[]'::json) as minor_names,
          (select max(e.created_at) from public.login_events e where e.user_id = pg.id) as last_login_at,
          (select count(*) from public.login_events e where e.user_id = pg.id) as login_count,
          (select count(*) from public.attempts a where a.user_id = pg.id and a.status in ('submitted', 'evaluated')) as quizzes_taken,
          (select max(a.started_at) from public.attempts a where a.user_id = pg.id) as last_quiz_at
        from page pg
        left join public.categories mc on mc.id = pg.major_category_id
      ) r
    ), '[]'::json)
  ) into result;

  return result;
end;
$$;

grant execute on function admin_student_focus_list(text, int, int) to authenticated;
