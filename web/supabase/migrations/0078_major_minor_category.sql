-- A separate signal from preferred_category_ids (which is purely a
-- dashboard display filter, changeable anytime). Major/minor is an
-- onboarding question asked once, surfaced in admin analytics as a
-- distribution of what students are actually preparing for.
alter table profiles add column if not exists major_category_id uuid references categories (id) on delete set null;
alter table profiles add column if not exists minor_category_ids uuid[] not null default '{}';

create or replace function admin_major_minor_stats() returns json
language plpgsql security definer stable set search_path = '' as $$
declare
  result json;
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;

  select json_build_object(
    'total_answered', (select count(*) from public.profiles where major_category_id is not null),
    'major', coalesce((
      select json_agg(x order by x.count desc) from (
        select c.id, c.name_en, count(p.id) as count
        from public.categories c
        join public.profiles p on p.major_category_id = c.id
        group by c.id, c.name_en
      ) x
    ), '[]'::json),
    'minor', coalesce((
      select json_agg(x order by x.count desc) from (
        select c.id, c.name_en, count(p.id) as count
        from public.categories c
        join public.profiles p on c.id = any(p.minor_category_ids)
        group by c.id, c.name_en
      ) x
    ), '[]'::json)
  ) into result;

  return result;
end;
$$;

grant execute on function admin_major_minor_stats() to authenticated;
