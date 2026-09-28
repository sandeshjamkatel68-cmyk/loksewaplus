-- Admin analytics: who logged in when, what quizzes they played, overall
-- stats, and an unpaginated-capable users list. Everything sensitive is
-- exposed only through SECURITY DEFINER functions gated on is_staff_or_above().

-- One row per session start (the app records it once per browser session).
create table if not exists login_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  user_agent text
);
create index if not exists login_events_created_at_idx on login_events (created_at desc);
create index if not exists login_events_user_idx on login_events (user_id, created_at desc);

alter table login_events enable row level security;
create policy login_events_insert_own on login_events for insert with check (user_id = auth.uid());
create policy login_events_select_staff on login_events for select using (is_staff_or_above());

-- Backfill: at least each existing user's most recent sign-in.
insert into login_events (user_id, created_at)
select p.id, u.last_sign_in_at
from profiles p
join auth.users u on u.id = p.id
where u.last_sign_in_at is not null
  and not exists (select 1 from login_events e where e.user_id = p.id);

-- Paginated / searchable users list with last login + quiz counts.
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
          pg.id, pg.email, pg.first_name, pg.last_name, pg.role, pg.status, pg.xp, pg.created_at,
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

-- One user's recent logins and quizzes.
create or replace function admin_user_activity(p_user_id uuid) returns json
language plpgsql security definer stable set search_path = '' as $$
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;

  return json_build_object(
    'logins', coalesce((
      select json_agg(x) from (
        select e.created_at, e.user_agent from public.login_events e
        where e.user_id = p_user_id order by e.created_at desc limit 20
      ) x
    ), '[]'::json),
    'quizzes', coalesce((
      select json_agg(x) from (
        select a.id, a.started_at, a.submitted_at, a.status, a.percentage, a.correct_count, a.wrong_count,
               a.duration_taken_seconds, s.title_en as set_title
        from public.attempts a
        left join public.question_sets s on s.id = a.set_id
        where a.user_id = p_user_id order by a.started_at desc limit 30
      ) x
    ), '[]'::json)
  );
end;
$$;

-- Site-wide analytics for the last p_days days.
create or replace function admin_analytics(p_days int default 30) returns json
language plpgsql security definer stable set search_path = '' as $$
declare
  since timestamptz := date_trunc('day', now()) - ((greatest(p_days, 1) - 1) || ' days')::interval;
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;

  return json_build_object(
    'totals', json_build_object(
      'users', (select count(*) from public.profiles),
      'new_users', (select count(*) from public.profiles where created_at >= since),
      'logins', (select count(*) from public.login_events where created_at >= since),
      'active_users', (select count(distinct user_id) from public.login_events where created_at >= since),
      'quizzes', (select count(*) from public.attempts where started_at >= since),
      'quizzes_completed', (select count(*) from public.attempts where started_at >= since and status in ('submitted', 'evaluated')),
      'avg_score', (select round(avg(percentage)::numeric, 1) from public.attempts where started_at >= since and percentage is not null),
      'active_now', (select count(distinct user_id) from public.login_events where created_at >= now() - interval '15 minutes')
    ),
    'daily', coalesce((
      select json_agg(d order by d.day) from (
        select
          to_char(g.day, 'YYYY-MM-DD') as day,
          (select count(*) from public.profiles p where p.created_at >= g.day and p.created_at < g.day + interval '1 day') as signups,
          (select count(distinct e.user_id) from public.login_events e where e.created_at >= g.day and e.created_at < g.day + interval '1 day') as active_users,
          (select count(*) from public.attempts a where a.started_at >= g.day and a.started_at < g.day + interval '1 day') as quizzes
        from generate_series(since, date_trunc('day', now()), interval '1 day') as g(day)
      ) d
    ), '[]'::json),
    'hourly', coalesce((
      select json_agg(h order by h.hour) from (
        select gs.hour,
               (select count(*) from public.login_events e
                 where e.created_at >= since and extract(hour from e.created_at at time zone 'Asia/Kathmandu') = gs.hour) as logins
        from generate_series(0, 23) as gs(hour)
      ) h
    ), '[]'::json),
    'top_sets', coalesce((
      select json_agg(t) from (
        select s.title_en as title, count(*) as plays, round(avg(a.percentage)::numeric, 1) as avg_score
        from public.attempts a join public.question_sets s on s.id = a.set_id
        where a.started_at >= since
        group by s.id, s.title_en order by count(*) desc limit 10
      ) t
    ), '[]'::json),
    'top_users', coalesce((
      select json_agg(t) from (
        select coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name,
               p.email, count(*) as quizzes
        from public.attempts a join public.profiles p on p.id = a.user_id
        where a.started_at >= since
        group by p.id, p.first_name, p.last_name, p.email order by count(*) desc limit 10
      ) t
    ), '[]'::json),
    'recent_logins', coalesce((
      select json_agg(t) from (
        select e.created_at, p.email,
               coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name
        from public.login_events e join public.profiles p on p.id = e.user_id
        order by e.created_at desc limit 25
      ) t
    ), '[]'::json),
    'recent_quizzes', coalesce((
      select json_agg(t) from (
        select a.started_at, a.status, a.percentage, p.email,
               coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name,
               s.title_en as set_title
        from public.attempts a
        join public.profiles p on p.id = a.user_id
        left join public.question_sets s on s.id = a.set_id
        order by a.started_at desc limit 25
      ) t
    ), '[]'::json)
  );
end;
$$;

grant execute on function admin_users_list(text, text, int, int) to authenticated;
grant execute on function admin_user_activity(uuid) to authenticated;
grant execute on function admin_analytics(int) to authenticated;
