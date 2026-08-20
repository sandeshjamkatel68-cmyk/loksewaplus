-- "Practice mistakes" on the dashboard/mistake bank never actually
-- worked — the page only listed mistakes with a "coming soon" note,
-- since a student can't create a question_set directly (question_sets
-- RLS is staff-only for insert). This RPC builds one on their behalf:
-- a small, untimed, ad-hoc set made from their current unmastered
-- mistakes, reusing the existing play/grading pipeline unchanged.
--
-- subject_id is left null on purpose — that's how the app tells these
-- apart from real admin-authored sets everywhere they're listed (see
-- the subject_id is not null filter added to useAdminSets and the
-- subject-scoped useSetsForSubject query, which naturally excludes
-- them from student exam browsing too).

create or replace function start_mistake_practice(p_limit int default 20)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_set_id uuid;
  v_question_count int;
begin
  create temporary table tmp_mistake_questions on commit drop as
    select question_id
    from public.user_mistakes
    where user_id = auth.uid() and mastered = false
    order by last_wrong_at desc
    limit p_limit;

  select count(*) into v_question_count from tmp_mistake_questions;
  if v_question_count = 0 then
    raise exception 'No unmastered mistakes to practice';
  end if;

  insert into public.question_sets (title_en, title_ne, slug, mode, access, duration_seconds, status, created_by)
  values (
    'Mistake Practice',
    'गल्ती अभ्यास',
    'mistake-practice-' || replace(gen_random_uuid()::text, '-', ''),
    'practice',
    'free',
    0,
    'published',
    auth.uid()
  )
  returning id into v_set_id;

  insert into public.set_questions (set_id, question_id, sort_order)
  select v_set_id, question_id, row_number() over ()
  from tmp_mistake_questions;

  return v_set_id;
end;
$$;

grant execute on function start_mistake_practice(int) to authenticated;
