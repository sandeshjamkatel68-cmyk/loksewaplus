-- Lets student-facing topic-card queries know which topics have a
-- published PDF document attached, so cards don't show "Coming soon"
-- for a topic that has a document but zero question sets — students
-- can't SELECT topic_documents directly (staff-only RLS), so this
-- returns only topic_ids, nothing sensitive.
create or replace function topics_with_documents(p_subject_id uuid) returns uuid[]
language sql security definer stable set search_path = '' as $$
  select coalesce(array_agg(distinct d.topic_id), '{}')
  from public.topic_documents d
  join public.topics t on t.id = d.topic_id
  where t.subject_id = p_subject_id and d.status = 'published';
$$;
grant execute on function topics_with_documents(uuid) to authenticated, anon;
