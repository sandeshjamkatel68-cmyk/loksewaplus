-- Real server-side grading. Runs as SECURITY DEFINER so it can read
-- question_options.is_correct (staff-only per 0013's RLS fix) and write
-- profiles.xp / user_mistakes (both blocked for students by 0012's RLS)
-- on the caller's behalf — the sanctioned exception described in
-- initialplan.md §4.2/§4.3, not a hole: every check below is keyed off
-- auth.uid() actually owning the attempt in question.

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
  r record;
begin
  select * into v_attempt from public.attempts where id = p_attempt_id;

  if v_attempt.id is null or v_attempt.user_id <> auth.uid() then
    raise exception 'Attempt not found';
  end if;
  if v_attempt.status <> 'in_progress' then
    raise exception 'Attempt already submitted';
  end if;

  -- Grade every answered/skipped question against the real answer key.
  for r in
    select
      aa.id as answer_id,
      aa.question_id,
      aa.selected_option_ids,
      q.type,
      q.marks,
      q.negative_marks,
      q.difficulty,
      (
        select array_agg(o.id order by o.label)
        from public.question_options o
        where o.question_id = q.id and o.is_correct
      ) as correct_option_ids
    from public.attempt_answers aa
    join public.questions q on q.id = aa.question_id
    where aa.attempt_id = p_attempt_id
  loop
    v_question_count := v_question_count + 1;
    v_max_score := v_max_score + r.marks;

    if r.type = 'subjective' then
      v_pending_subjective := v_pending_subjective + 1;
      -- left ungraded (is_correct/marks_awarded stay null) until a
      -- reviewer grades it — see the separate subjective-grading item.
      continue;
    end if;

    if r.selected_option_ids is null or array_length(r.selected_option_ids, 1) is null then
      v_skipped := v_skipped + 1;
      update public.attempt_answers set marks_awarded = 0 where id = r.answer_id;
      continue;
    end if;

    -- Set equality regardless of selection order (matters for mcq_multi).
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

  -- A previously-missed question answered correctly this time counts
  -- toward mastery. (Simplification: flips on any correct re-attempt
  -- rather than tracking a 2-in-a-row streak — the streak column isn't
  -- in the schema yet; revisit if that nuance turns out to matter.)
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

  -- Was this genuinely the user's first evaluated/submitted attempt at
  -- this set? Re-derived here rather than trusted from the client.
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

    -- Suspicious-speed guard: too fast to have plausibly read the
    -- questions. Attempt still counts, just earns nothing.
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

grant execute on function submit_attempt(uuid) to authenticated;

-- Post-submission full detail — the one place a student legitimately
-- sees is_correct, gated to their own already-graded attempts only.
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
      'selected_option_ids', aa.selected_option_ids,
      'is_correct', aa.is_correct,
      'is_bookmarked', aa.is_bookmarked,
      'marks_awarded', aa.marks_awarded,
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
    where aa.attempt_id = p_attempt_id
    order by aa.created_at;
end;
$$;

grant execute on function get_attempt_review(uuid) to authenticated;
