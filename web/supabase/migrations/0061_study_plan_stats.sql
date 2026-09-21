-- Backs the dashboard's exam-countdown card: how many of a category's
-- published sets the caller still hasn't completed. Resolves a set's
-- category the same way get_leaderboard does — direct, or via its
-- topic/subject/level chain — since about a third of sets only carry a
-- topic_id, not a direct category_id.
create or replace function get_study_plan_stats(p_category uuid)
returns table (total_sets bigint, remaining_sets bigint)
language sql stable security definer set search_path = '' as $$
  with scoped as (
    select qs.id
    from public.question_sets qs
    left join public.topics t on t.id = qs.topic_id
    left join public.subjects s on s.id = coalesce(qs.subject_id, t.subject_id)
    left join public.levels l on l.id = coalesce(qs.level_id, s.level_id)
    where qs.status = 'published'
      and coalesce(qs.category_id, l.category_id) = p_category
  )
  select
    count(*)::bigint as total_sets,
    count(*) filter (
      where scoped.id not in (
        select set_id from public.attempts
        where user_id = auth.uid() and status in ('submitted', 'evaluated') and set_id is not null
      )
    )::bigint as remaining_sets
  from scoped;
$$;

revoke all on function get_study_plan_stats(uuid) from public, anon;
grant execute on function get_study_plan_stats(uuid) to authenticated;
