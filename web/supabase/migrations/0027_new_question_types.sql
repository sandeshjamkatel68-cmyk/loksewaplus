-- Adds fill_blank and numeric question types (Phase 5l). Their answer
-- keys cannot live on `questions` — that table's RLS (0012) lets any
-- signed-in student read published rows in full, no column-level
-- restriction, so a `correct_text`/`correct_numeric` column there would
-- leak the answer before submission (the exact bug already caught and
-- fixed once for MCQ options via question_options/question_options_public
-- in 0013). question_answer_key mirrors that same staff-only split.

alter table questions drop constraint questions_type_check;
alter table questions add constraint questions_type_check
  check (type in ('mcq_single', 'mcq_multi', 'true_false', 'subjective', 'fill_blank', 'numeric'));

alter table questions add column if not exists year_asked int;
alter table questions add column if not exists primary_language text check (primary_language in ('en', 'ne'));

create table if not exists question_answer_key (
  question_id uuid primary key references questions (id) on delete cascade,
  -- Pipe-delimited accepted alternatives for fill_blank, e.g. "Kathmandu|kathmandu city".
  -- Split and normalized (trim + casefold) at grading time.
  correct_text text,
  correct_numeric numeric,
  numeric_tolerance numeric not null default 0
);

alter table question_answer_key enable row level security;
create policy question_answer_key_rw on question_answer_key for all
  using (is_staff_or_above()) with check (is_staff_or_above());

-- Grading + review RPCs extended for the two new auto-graded types.
-- Both grade immediately (unlike subjective essays) — no review queue.
create or replace function submit_attempt(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.attempts%rowtype;
  v_score numeric := 0;
  v_max_score numeric := 0;
  v_correct int := 0;
  v_wrong int := 0;
  v_skipped int := 0;
  v_pending_subjective int := 0;
  v_question_count int := 0;
  v_avg_difficulty numeric;
  v_duration int;
  v_is_first_attempt boolean;
  v_xp int := 0;
  v_today_xp int;
  v_status text;
  v_alt text;
  v_is_match boolean;
  v_numeric_answer numeric;
  r record;
begin
  select * into v_attempt from public.attempts where id = p_attempt_id;

  if v_attempt.id is null or v_attempt.user_id <> auth.uid() then
    raise exception 'Attempt not found';
  end if;
  if v_attempt.status <> 'in_progress' then
    raise exception 'Attempt already submitted';
  end if;

  for r in
    select
      aa.id as answer_id,
      aa.question_id,
      aa.selected_option_ids,
      aa.subjective_answer,
      q.type,
      q.marks,
      q.negative_marks,
      q.difficulty,
      (
        select array_agg(o.id order by o.label)
        from public.question_options o
        where o.question_id = q.id and o.is_correct
      ) as correct_option_ids,
      k.correct_text,
      k.correct_numeric,
      k.numeric_tolerance
    from public.attempt_answers aa
    join public.questions q on q.id = aa.question_id
    left join public.question_answer_key k on k.question_id = q.id
    where aa.attempt_id = p_attempt_id
  loop
    v_question_count := v_question_count + 1;
    v_max_score := v_max_score + r.marks;

    if r.type = 'subjective' then
      if r.subjective_answer is null or length(trim(r.subjective_answer)) = 0 then
        v_skipped := v_skipped + 1;
        update public.attempt_answers set marks_awarded = 0 where id = r.answer_id;
      else
        v_pending_subjective := v_pending_subjective + 1;
      end if;
      continue;
    end if;

    if r.type = 'fill_blank' then
      if r.subjective_answer is null or length(trim(r.subjective_answer)) = 0 then
        v_skipped := v_skipped + 1;
        update public.attempt_answers set marks_awarded = 0 where id = r.answer_id;
        continue;
      end if;

      v_is_match := false;
      for v_alt in select trim(unnest(string_to_array(coalesce(r.correct_text, ''), '|')))
      loop
        if length(v_alt) > 0 and lower(trim(r.subjective_answer)) = lower(v_alt) then
          v_is_match := true;
        end if;
      end loop;

      if v_is_match then
        v_correct := v_correct + 1;
        v_score := v_score + r.marks;
        update public.attempt_answers set is_correct = true, marks_awarded = r.marks where id = r.answer_id;
      else
        v_wrong := v_wrong + 1;
        v_score := v_score - r.negative_marks;
        update public.attempt_answers set is_correct = false, marks_awarded = -r.negative_marks where id = r.answer_id;

        insert into public.user_mistakes (user_id, question_id, wrong_count, last_wrong_at, mastered)
        values (v_attempt.user_id, r.question_id, 1, now(), false)
        on conflict (user_id, question_id) do update
          set wrong_count = public.user_mistakes.wrong_count + 1,
              last_wrong_at = now(),
              mastered = false;
      end if;
      continue;
    end if;

    if r.type = 'numeric' then
      if r.subjective_answer is null or length(trim(r.subjective_answer)) = 0 then
        v_skipped := v_skipped + 1;
        update public.attempt_answers set marks_awarded = 0 where id = r.answer_id;
        continue;
      end if;

      begin
        v_numeric_answer := trim(r.subjective_answer)::numeric;
      exception when others then
        v_numeric_answer := null;
      end;

      if v_numeric_answer is not null and r.correct_numeric is not null
         and abs(v_numeric_answer - r.correct_numeric) <= coalesce(r.numeric_tolerance, 0) then
        v_correct := v_correct + 1;
        v_score := v_score + r.marks;
        update public.attempt_answers set is_correct = true, marks_awarded = r.marks where id = r.answer_id;
      else
        v_wrong := v_wrong + 1;
        v_score := v_score - r.negative_marks;
        update public.attempt_answers set is_correct = false, marks_awarded = -r.negative_marks where id = r.answer_id;

        insert into public.user_mistakes (user_id, question_id, wrong_count, last_wrong_at, mastered)
        values (v_attempt.user_id, r.question_id, 1, now(), false)
        on conflict (user_id, question_id) do update
          set wrong_count = public.user_mistakes.wrong_count + 1,
              last_wrong_at = now(),
              mastered = false;
      end if;
      continue;
    end if;

    if r.selected_option_ids is null or array_length(r.selected_option_ids, 1) is null then
      v_skipped := v_skipped + 1;
      update public.attempt_answers set marks_awarded = 0 where id = r.answer_id;
      continue;
    end if;

    if r.selected_option_ids @> coalesce(r.correct_option_ids, array[]::uuid[])
       and coalesce(r.correct_option_ids, array[]::uuid[]) @> r.selected_option_ids then
      v_correct := v_correct + 1;
      v_score := v_score + r.marks;
      update public.attempt_answers
        set is_correct = true, marks_awarded = r.marks
        where id = r.answer_id;
    else
      v_wrong := v_wrong + 1;
      v_score := v_score - r.negative_marks;
      update public.attempt_answers
        set is_correct = false, marks_awarded = -r.negative_marks
        where id = r.answer_id;

      insert into public.user_mistakes (user_id, question_id, wrong_count, last_wrong_at, mastered)
      values (v_attempt.user_id, r.question_id, 1, now(), false)
      on conflict (user_id, question_id) do update
        set wrong_count = public.user_mistakes.wrong_count + 1,
            last_wrong_at = now(),
            mastered = false;
    end if;
  end loop;

  update public.user_mistakes um
  set mastered = true
  from public.attempt_answers aa
  where um.user_id = v_attempt.user_id
    and um.question_id = aa.question_id
    and aa.attempt_id = p_attempt_id
    and aa.is_correct = true
    and um.mastered = false;

  v_status := case when v_pending_subjective > 0 then 'submitted' else 'evaluated' end;
  v_duration := extract(epoch from (now() - v_attempt.started_at))::int;

  select not exists (
    select 1 from public.attempts
    where user_id = v_attempt.user_id
      and set_id = v_attempt.set_id
      and id <> v_attempt.id
      and status in ('submitted', 'evaluated')
  ) into v_is_first_attempt;

  if v_is_first_attempt and v_max_score > 0 and v_question_count > 0 then
    select avg(case difficulty when 'easy' then 0.8 when 'hard' then 1.3 else 1.0 end)
      into v_avg_difficulty
    from public.attempt_answers aa join public.questions q on q.id = aa.question_id
    where aa.attempt_id = p_attempt_id;

    v_xp := round(
      greatest(0, (v_score / v_max_score) * 100)
      * coalesce(v_avg_difficulty, 1.0)
      * least(1.0, v_question_count::numeric / 50)
    )::int;
    v_xp := least(v_xp, 200);

    if v_duration < v_question_count * 2 then
      v_xp := 0;
    end if;

    if v_xp > 0 then
      select coalesce(sum(points), 0) into v_today_xp
      from public.xp_events
      where user_id = v_attempt.user_id and created_at >= date_trunc('day', now());

      v_xp := greatest(0, least(v_xp, 1000 - v_today_xp));
    end if;
  end if;

  update public.attempts set
    submitted_at = now(),
    duration_taken_seconds = v_duration,
    score = v_score,
    max_score = v_max_score,
    percentage = case when v_max_score > 0 then round((v_score / v_max_score) * 100, 2) else 0 end,
    correct_count = v_correct,
    wrong_count = v_wrong,
    skipped_count = v_skipped,
    status = v_status,
    xp_awarded = v_xp,
    is_first_attempt = v_is_first_attempt
  where id = p_attempt_id;

  if v_xp > 0 then
    insert into public.xp_events (user_id, source, source_id, points)
    values (v_attempt.user_id, 'attempt', p_attempt_id, v_xp);

    update public.profiles set xp = xp + v_xp where id = v_attempt.user_id;
  end if;

  perform public.bump_streak(v_attempt.user_id);

  return jsonb_build_object(
    'attempt_id', p_attempt_id,
    'score', v_score,
    'max_score', v_max_score,
    'percentage', case when v_max_score > 0 then round((v_score / v_max_score) * 100, 2) else 0 end,
    'correct_count', v_correct,
    'wrong_count', v_wrong,
    'skipped_count', v_skipped,
    'status', v_status,
    'xp_awarded', v_xp,
    'is_first_attempt', v_is_first_attempt
  );
end;
$$;

-- Extend the student-facing review payload with the real correct answer
-- for fill_blank/numeric, same treatment question_options gets for MCQ.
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
    where aa.attempt_id = p_attempt_id
    order by aa.created_at;
end;
$$;

grant execute on function submit_attempt(uuid) to authenticated;
grant execute on function get_attempt_review(uuid) to authenticated;
