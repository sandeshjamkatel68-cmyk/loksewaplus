create index if not exists xp_events_created_at_idx on xp_events (created_at);

-- Ranked XP for any window (today / week / month / all time) and optionally
-- one category. Returns the top p_limit plus the caller's own row so "your
-- rank" is right even when it's outside the top. Exposes only the safe
-- public_profiles columns. A set's category is resolved through its own
-- category_id, or failing that through its topic/subject/level, because
-- some sets only carry a topic or subject.
create or replace function get_leaderboard(
  p_since timestamptz default null,
  p_category uuid default null,
  p_limit int default 50
) returns table (user_id uuid, display_name text, points bigint, rank bigint, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with scoped as (
    select e.user_id, sum(e.points)::bigint as points
    from public.xp_events e
    left join public.attempts a on e.source = 'attempt' and a.id = e.source_id
    left join public.question_sets qs on qs.id = a.set_id
    left join public.topics t on t.id = qs.topic_id
    left join public.subjects s on s.id = coalesce(qs.subject_id, t.subject_id)
    left join public.levels l on l.id = coalesce(qs.level_id, s.level_id)
    where (p_since is null or e.created_at >= p_since)
      and (p_category is null or coalesce(qs.category_id, l.category_id) = p_category)
    group by e.user_id
    having sum(e.points) > 0
  ), ranked as (
    select sc.user_id, sc.points, rank() over (order by sc.points desc) as rank
    from scoped sc
  )
  select r.user_id, pp.display_name, r.points, r.rank, (r.user_id = auth.uid()) as is_me
  from ranked r
  join public.public_profiles pp on pp.id = r.user_id
  where r.rank <= p_limit or r.user_id = auth.uid()
  order by r.rank, pp.display_name;
$$;

revoke all on function get_leaderboard(timestamptz, uuid, int) from public, anon;
grant execute on function get_leaderboard(timestamptz, uuid, int) to authenticated;
