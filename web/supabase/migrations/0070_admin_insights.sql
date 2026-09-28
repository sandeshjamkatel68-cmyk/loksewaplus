-- Deeper admin analytics: period-over-period totals, retention cohorts, signup
-- funnel, question/set health, platform split, at-risk users, popularity and
-- feature usage. Day buckets use Nepal time. "Active" means any login or quiz
-- start that day (login_events only exists from the analytics rollout, so quiz
-- activity backs it up for older history).

create or replace function _activity() returns table (user_id uuid, day date)
language sql stable security definer set search_path = '' as $$
  select e.user_id, (e.created_at at time zone 'Asia/Kathmandu')::date from public.login_events e
  union
  select a.user_id, (a.started_at at time zone 'Asia/Kathmandu')::date from public.attempts a
$$;
revoke all on function _activity() from public, anon, authenticated;

create or replace function admin_insights(p_from date, p_to date) returns json
language plpgsql security definer stable set search_path = '' as $$
declare
  tz constant text := 'Asia/Kathmandu';
  today date := (now() at time zone 'Asia/Kathmandu')::date;
  d_to date := least(greatest(p_from, p_to), (now() at time zone 'Asia/Kathmandu')::date);
  d_from date;
  ndays int;
  from_ts timestamptz;
  to_ts timestamptz;
  prev_from_ts timestamptz;
  result json;
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;

  d_from := least(p_from, p_to);
  if d_from > d_to then d_from := d_to; end if;
  if d_to - d_from > 365 then d_from := d_to - 365; end if;
  ndays := d_to - d_from + 1;
  from_ts := d_from::timestamp at time zone tz;
  to_ts := (d_to + 1)::timestamp at time zone tz;
  prev_from_ts := (d_from - ndays)::timestamp at time zone tz;

  with
  act as materialized (select a.user_id, a.day from public._activity() a),
  totals as (
    select json_build_object(
      'users', (select count(*) from public.profiles),
      'new_users', (select count(*) from public.profiles where created_at >= from_ts and created_at < to_ts),
      'new_users_prev', (select count(*) from public.profiles where created_at >= prev_from_ts and created_at < from_ts),
      'active_users', (select count(distinct user_id) from act where day between d_from and d_to),
      'active_users_prev', (select count(distinct user_id) from act where day between d_from - ndays and d_from - 1),
      'logins', (select count(*) from public.login_events where created_at >= from_ts and created_at < to_ts),
      'logins_prev', (select count(*) from public.login_events where created_at >= prev_from_ts and created_at < from_ts),
      'quizzes', (select count(*) from public.attempts where started_at >= from_ts and started_at < to_ts),
      'quizzes_prev', (select count(*) from public.attempts where started_at >= prev_from_ts and started_at < from_ts),
      'completed', (select count(*) from public.attempts where started_at >= from_ts and started_at < to_ts and status in ('submitted', 'evaluated')),
      'completed_prev', (select count(*) from public.attempts where started_at >= prev_from_ts and started_at < from_ts and status in ('submitted', 'evaluated')),
      'avg_score', (select round(avg(percentage)::numeric, 1) from public.attempts where started_at >= from_ts and started_at < to_ts and percentage is not null),
      'avg_score_prev', (select round(avg(percentage)::numeric, 1) from public.attempts where started_at >= prev_from_ts and started_at < from_ts and percentage is not null),
      'online_now', (
        select count(distinct uid) from (
          select user_id as uid from public.login_events where created_at > now() - interval '30 minutes'
          union
          select user_id from public.attempts where updated_at > now() - interval '30 minutes'
        ) x
      ),
      'dau_30', (select round((coalesce(sum(c), 0) / 30.0)::numeric, 1) from (select count(distinct user_id) c from act where day > today - 30 group by day) x),
      'mau_30', (select count(distinct user_id) from act where day > today - 30)
    ) as j
  ),
  daily as (
    select coalesce(json_agg(r order by r.day), '[]'::json) as j from (
      select
        d.day::text as day,
        (select count(*) from public.profiles p where (p.created_at at time zone tz)::date = d.day) as signups,
        (select count(distinct a.user_id) from act a where a.day = d.day) as active_users,
        (select count(distinct a.user_id) from act a join public.profiles p on p.id = a.user_id
           where a.day = d.day and (p.created_at at time zone tz)::date < d.day) as returning_users,
        (select count(*) from public.attempts t where (t.started_at at time zone tz)::date = d.day) as quizzes,
        (select count(*) from public.attempts t where (t.started_at at time zone tz)::date = d.day and t.status in ('submitted', 'evaluated')) as completed
      from generate_series(d_from, d_to, interval '1 day') as g(d0), lateral (select g.d0::date as day) d
    ) r
  ),
  hourly as (
    select coalesce(json_agg(r order by r.hour), '[]'::json) as j from (
      select gs.hour,
             (select count(*) from public.login_events e
               where e.created_at >= from_ts and e.created_at < to_ts
                 and extract(hour from e.created_at at time zone tz) = gs.hour) as logins
      from generate_series(0, 23) as gs(hour)
    ) r
  ),
  coh_users as (
    select p.id, (p.created_at at time zone tz)::date as sd,
           date_trunc('week', p.created_at at time zone tz)::date as wk
    from public.profiles p
    where p.created_at >= now() - interval '8 weeks'
  ),
  cohorts as (
    select coalesce(json_agg(r order by r.week), '[]'::json) as j from (
      select wk::text as week,
             count(*) as size,
             count(*) filter (where sd + 1 < today) as d1_n,
             count(*) filter (where sd + 1 < today and r1) as d1_r,
             count(*) filter (where sd + 7 < today) as d7_n,
             count(*) filter (where sd + 7 < today and r7) as d7_r,
             count(*) filter (where sd + 30 < today) as d30_n,
             count(*) filter (where sd + 30 < today and r30) as d30_r
      from (
        select c.id, c.sd, c.wk,
          exists (select 1 from act a where a.user_id = c.id and a.day = c.sd + 1) as r1,
          exists (select 1 from act a where a.user_id = c.id and a.day between c.sd + 1 and c.sd + 7) as r7,
          exists (select 1 from act a where a.user_id = c.id and a.day between c.sd + 1 and c.sd + 30) as r30
        from coh_users c
      ) f
      group by wk
    ) r
  ),
  funnel as (
    select json_build_object(
      'signed_up', count(*),
      'started_quiz', count(*) filter (where s),
      'completed_quiz', count(*) filter (where c),
      'came_back', count(*) filter (where r)
    ) as j
    from (
      select p.id,
        exists (select 1 from public.attempts t where t.user_id = p.id) as s,
        exists (select 1 from public.attempts t where t.user_id = p.id and t.status in ('submitted', 'evaluated')) as c,
        exists (select 1 from act a where a.user_id = p.id and a.day > (p.created_at at time zone tz)::date) as r
      from public.profiles p
      where p.created_at >= from_ts and p.created_at < to_ts
    ) x
  ),
  qstats as (
    select q.id, left(q.question_en, 160) as text, count(*) as n,
           round(100.0 * count(*) filter (where aa.is_correct) / count(*), 1) as correct_pct,
           round(100.0 * count(*) filter (where cardinality(aa.selected_option_ids) = 0 and aa.subjective_answer is null) / count(*), 1) as skip_pct,
           round(avg(aa.time_spent_seconds)::numeric, 1) as avg_secs
    from public.attempt_answers aa
    join public.attempts t on t.id = aa.attempt_id
    join public.questions q on q.id = aa.question_id
    where t.started_at >= from_ts and t.started_at < to_ts
      and t.status in ('submitted', 'evaluated')
      and q.type::text <> 'subjective'
    group by q.id, q.question_en
    having count(*) >= 5
  ),
  hard as (
    select coalesce(json_agg(r), '[]'::json) as j from (select * from qstats order by correct_pct asc, n desc limit 15) r
  ),
  skipped as (
    select coalesce(json_agg(r), '[]'::json) as j from (select * from qstats where skip_pct > 0 order by skip_pct desc, n desc limit 10) r
  ),
  set_health as (
    select coalesce(json_agg(r), '[]'::json) as j from (
      select s.id, s.title_en as title, count(*) as plays,
             round(100.0 * count(*) filter (where t.status in ('submitted', 'evaluated')) / count(*), 1) as completion_pct,
             round((avg(t.percentage) filter (where t.percentage is not null))::numeric, 1) as avg_score,
             round(((avg(t.duration_taken_seconds) filter (where t.duration_taken_seconds between 30 and 10800)) / 60.0)::numeric, 1) as avg_minutes,
             round((avg((select count(*) from public.attempt_answers aa where aa.attempt_id = t.id))
                    filter (where t.status not in ('submitted', 'evaluated')))::numeric, 1) as avg_answered_before_quit
      from public.attempts t
      join public.question_sets s on s.id = t.set_id
      where t.started_at >= from_ts and t.started_at < to_ts
      group by s.id, s.title_en
      having count(*) >= 3
      order by count(*) desc
      limit 25
    ) r
  ),
  platforms as (
    select coalesce(json_agg(r order by r.users desc), '[]'::json) as j from (
      select case
               when e.user_agent ~* 'wv\)' or e.user_agent ~* 'capacitor' then 'Android app'
               when e.user_agent ~* 'android' then 'Android browser'
               when e.user_agent ~* 'iphone|ipad' then 'iOS'
               when e.user_agent ~* 'windows' then 'Windows'
               when e.user_agent ~* 'macintosh|mac os' then 'Mac'
               when e.user_agent ~* 'linux' then 'Linux'
               else 'Other'
             end as platform,
             count(*) as logins, count(distinct e.user_id) as users
      from public.login_events e
      where e.created_at >= from_ts and e.created_at < to_ts and e.user_agent is not null
      group by 1
    ) r
  ),
  browsers as (
    select coalesce(json_agg(r order by r.users desc), '[]'::json) as j from (
      select case
               when e.user_agent ~* 'edg/' then 'Edge'
               when e.user_agent ~* 'firefox' then 'Firefox'
               when e.user_agent ~* 'wv\)' then 'App WebView'
               when e.user_agent ~* 'chrome|crios' then 'Chrome'
               when e.user_agent ~* 'safari' then 'Safari'
               else 'Other'
             end as browser,
             count(distinct e.user_id) as users
      from public.login_events e
      where e.created_at >= from_ts and e.created_at < to_ts and e.user_agent is not null
      group by 1
    ) r
  ),
  risk as (
    select p.id, p.email,
           coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name,
           la.last_active,
           (select count(*) from public.attempts t where t.user_id = p.id) as quizzes
    from public.profiles p
    cross join lateral (select max(a.day) as last_active from act a where a.user_id = p.id) la
    where p.role::text = 'student'
      and la.last_active between today - 60 and today - 7
      and exists (select 1 from public.attempts t where t.user_id = p.id)
  ),
  at_risk as (
    select json_build_object(
      'count', (select count(*) from risk),
      'users', coalesce((select json_agg(r) from (select id, email, name, last_active::text, quizzes from risk order by last_active desc limit 50) r), '[]'::json)
    ) as j
  ),
  playing as (
    select coalesce(json_agg(r), '[]'::json) as j from (
      select coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name,
             p.email, s.title_en as set_title, t.updated_at
      from public.attempts t
      join public.profiles p on p.id = t.user_id
      left join public.question_sets s on s.id = t.set_id
      where t.status = 'in_progress' and t.updated_at > now() - interval '30 minutes'
      order by t.updated_at desc limit 20
    ) r
  ),
  by_category as (
    select coalesce(json_agg(r), '[]'::json) as j from (
      select coalesce(c.name_en, 'Uncategorized') as name, count(*) as plays, count(distinct t.user_id) as users
      from public.attempts t
      join public.question_sets s on s.id = t.set_id
      left join public.categories c on c.id = s.category_id
      where t.started_at >= from_ts and t.started_at < to_ts
      group by 1 order by count(*) desc limit 10
    ) r
  ),
  by_subject as (
    select coalesce(json_agg(r), '[]'::json) as j from (
      select coalesce(sb.name_en, 'No subject') as name, count(*) as plays
      from public.attempts t
      join public.question_sets s on s.id = t.set_id
      left join public.subjects sb on sb.id = s.subject_id
      where t.started_at >= from_ts and t.started_at < to_ts
      group by 1 order by count(*) desc limit 12
    ) r
  ),
  never_played as (
    select json_build_object(
      'count', (select count(*) from public.question_sets s where s.status = 'published'
                 and not exists (select 1 from public.attempts t where t.set_id = s.id)),
      'sets', coalesce((select json_agg(r) from (
                 select s.title_en as title, coalesce(sb.name_en, '') as subject
                 from public.question_sets s left join public.subjects sb on sb.id = s.subject_id
                 where s.status = 'published' and not exists (select 1 from public.attempts t where t.set_id = s.id)
                 order by s.published_at desc nulls last limit 12) r), '[]'::json)
    ) as j
  ),
  features as (
    select json_build_object(
      'typing_tests', (select count(*) from public.typing_results where created_at >= from_ts and created_at < to_ts),
      'typing_users', (select count(distinct user_id) from public.typing_results where created_at >= from_ts and created_at < to_ts),
      'community_questions', (select count(*) from public.community_questions where created_at >= from_ts and created_at < to_ts),
      'community_answers', (select count(*) from public.community_answers where created_at >= from_ts and created_at < to_ts),
      'bookmarks', (select count(*) from public.user_bookmarks where created_at >= from_ts and created_at < to_ts),
      'bookmark_users', (select count(distinct user_id) from public.user_bookmarks where created_at >= from_ts and created_at < to_ts)
    ) as j
  ),
  recent_logins as (
    select coalesce(json_agg(r), '[]'::json) as j from (
      select e.created_at, p.email,
             coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name
      from public.login_events e join public.profiles p on p.id = e.user_id
      order by e.created_at desc limit 25
    ) r
  ),
  recent_quizzes as (
    select coalesce(json_agg(r), '[]'::json) as j from (
      select a.started_at, a.status, a.percentage, p.email,
             coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name,
             s.title_en as set_title
      from public.attempts a
      join public.profiles p on p.id = a.user_id
      left join public.question_sets s on s.id = a.set_id
      order by a.started_at desc limit 25
    ) r
  ),
  top_users as (
    select coalesce(json_agg(r), '[]'::json) as j from (
      select coalesce(nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), split_part(p.email, '@', 1)) as name,
             p.email, count(*) as quizzes
      from public.attempts a join public.profiles p on p.id = a.user_id
      where a.started_at >= from_ts and a.started_at < to_ts
      group by p.id, p.first_name, p.last_name, p.email order by count(*) desc limit 10
    ) r
  )
  select json_build_object(
    'range', json_build_object('from', d_from::text, 'to', d_to::text, 'days', ndays),
    'totals', (select j from totals),
    'daily', (select j from daily),
    'hourly', (select j from hourly),
    'cohorts', (select j from cohorts),
    'funnel', (select j from funnel),
    'hard_questions', (select j from hard),
    'skipped_questions', (select j from skipped),
    'set_health', (select j from set_health),
    'platforms', (select j from platforms),
    'browsers', (select j from browsers),
    'at_risk', (select j from at_risk),
    'playing_now', (select j from playing),
    'by_category', (select j from by_category),
    'by_subject', (select j from by_subject),
    'never_played', (select j from never_played),
    'features', (select j from features),
    'recent_logins', (select j from recent_logins),
    'recent_quizzes', (select j from recent_quizzes),
    'top_users', (select j from top_users)
  ) into result;

  return result;
end;
$$;

grant execute on function admin_insights(date, date) to authenticated;
