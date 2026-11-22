-- Per-set leaderboard: ranks each user's best attempt on one set, so a
-- student can see how they stack up against everyone else who's played
-- this exact set (not just their XP standing on the global leaderboard).
-- Mirrors get_leaderboard's shape: top p_limit rows plus the caller's own
-- row even when it falls outside that window.
create or replace function get_set_leaderboard(
  p_set_id uuid,
  p_limit int default 50
) returns table (
  user_id uuid,
  display_name text,
  percentage numeric,
  score numeric,
  max_score numeric,
  duration_taken_seconds int,
  rank bigint,
  is_me boolean
)
language sql stable security definer set search_path = '' as $$
  with best as (
    select distinct on (a.user_id)
      a.user_id, a.percentage, a.score, a.max_score, a.duration_taken_seconds
    from public.attempts a
    where a.set_id = p_set_id
      and a.status in ('submitted', 'evaluated')
    order by a.user_id, a.percentage desc nulls last, a.duration_taken_seconds asc nulls last, a.submitted_at asc
  ), ranked as (
    select b.*, rank() over (
      order by b.percentage desc nulls last, b.duration_taken_seconds asc nulls last
    ) as rank
    from best b
  )
  select r.user_id, pp.display_name, r.percentage, r.score, r.max_score, r.duration_taken_seconds, r.rank,
    (r.user_id = auth.uid()) as is_me
  from ranked r
  join public.public_profiles pp on pp.id = r.user_id
  where r.rank <= p_limit or r.user_id = auth.uid()
  order by r.rank, pp.display_name;
$$;

revoke all on function get_set_leaderboard(uuid, int) from public, anon;
grant execute on function get_set_leaderboard(uuid, int) to authenticated;
