-- Per-student major/minor list for the new Admin > Student Focus page
-- (the aggregate counts already exist via admin_major_minor_stats,
-- 0078). This is the "which student picked which subject" half.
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
          pg.id, pg.email, pg.first_name, pg.last_name, pg.created_at,
          mc.name_en as major_name,
          coalesce((
            select json_agg(c.name_en order by c.name_en)
            from public.categories c
            where c.id = any(pg.minor_category_ids)
          ), '[]'::json) as minor_names
        from page pg
        left join public.categories mc on mc.id = pg.major_category_id
      ) r
    ), '[]'::json)
  ) into result;

  return result;
end;
$$;

grant execute on function admin_student_focus_list(text, int, int) to authenticated;
