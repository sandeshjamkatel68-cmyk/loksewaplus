-- profiles.streak_days exists but nothing has ever updated it — the
-- dashboard's "day streak" badge has been showing a hardcoded mock
-- number. Fold real tracking into submit_attempt: an attempt submitted
-- today extends the streak if the user was last active yesterday,
-- resets to 1 if there's a gap, and no-ops if they've already been
-- active today (so retaking a set the same day doesn't double-count).
create or replace function bump_streak(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last_active date;
begin
  select last_active_date into v_last_active from public.profiles where id = p_user_id;

  update public.profiles
  set
    streak_days = case
      when v_last_active = current_date then streak_days
      when v_last_active = current_date - 1 then streak_days + 1
      else 1
    end,
    last_active_date = current_date
  where id = p_user_id;
end;
$$;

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
