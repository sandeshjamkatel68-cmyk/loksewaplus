-- The review-answers screen ordered questions by attempt_answers.created_at
-- (effectively arbitrary insertion order from the pre-seed step at attempt
-- start), which matched neither the set's real canonical order nor the
-- per-student shuffled order the play page actually showed when
-- shuffle_questions is on. Order by the real set_questions.sort_order
-- instead, giving a stable canonical order to build on; the client then
-- re-applies the exact same seededShuffle used at play-time on top of this
-- when the set has shuffle_questions enabled (see useAttemptReview).
create or replace function get_attempt_review(p_attempt_id uuid)
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.attempts%rowtype;
begin
  select * into v_attempt from public.attempts where id = p_attempt_id;

  if v_attempt.id is null or v_attempt.user_id <> auth.uid() then
    raise exception 'Attempt not found';
  end if;
  if v_attempt.status not in ('submitted', 'evaluated') then
    raise exception 'Attempt not yet submitted';
  end if;

  return query
    select jsonb_build_object(
      'question_id', q.id,
      'question_en', q.question_en,
      'question_ne', q.question_ne,
      'explanation_en', q.explanation_en,
      'explanation_ne', q.explanation_ne,
      'source', q.source,
      'type', q.type,
      'marks', q.marks,
      'selected_option_ids', aa.selected_option_ids,
      'subjective_answer', aa.subjective_answer,
      'reviewer_feedback', aa.reviewer_feedback,
      'is_correct', aa.is_correct,
      'is_bookmarked', aa.is_bookmarked,
      'marks_awarded', aa.marks_awarded,
      'correct_text', case when q.type = 'fill_blank' then k.correct_text end,
      'correct_numeric', case when q.type = 'numeric' then k.correct_numeric end,
      'options', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', o.id, 'label', o.label, 'text_en', o.text_en, 'text_ne', o.text_ne, 'is_correct', o.is_correct
        ) order by o.label), '[]'::jsonb)
        from public.question_options o
        where o.question_id = q.id
      )
    )
    from public.attempt_answers aa
    join public.questions q on q.id = aa.question_id
    left join public.question_answer_key k on k.question_id = q.id
    left join public.set_questions sq on sq.set_id = v_attempt.set_id and sq.question_id = aa.question_id
    where aa.attempt_id = p_attempt_id
    order by sq.sort_order nulls last, aa.created_at;
end;
$$;

grant execute on function get_attempt_review(uuid) to authenticated;
