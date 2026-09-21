-- Real spaced repetition for the mistake bank. Previously a mistake was
-- marked mastered() on any single correct re-attempt, and the practice
-- set was always just "your 20 most recently wrong" questions — no
-- actual scheduling. This adds a doubling review interval (1 -> 2 -> 4
-- -> 8 -> 16 -> 32 days, graduating to mastered after a correct answer
-- at the 32-day interval) and has the practice set prioritize whatever
-- is actually due for review.

alter table user_mistakes add column if not exists interval_days int not null default 1;
alter table user_mistakes add column if not exists next_review_at timestamptz not null default now();
create index if not exists user_mistakes_next_review_idx on user_mistakes (user_id, next_review_at) where not mastered;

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

        insert into public.user_mistakes (user_id, question_id, wrong_count, last_wrong_at, mastered, interval_days, next_review_at)
        values (v_attempt.user_id, r.question_id, 1, now(), false, 1, now())
        on conflict (user_id, question_id) do update
          set wrong_count = public.user_mistakes.wrong_count + 1,
              last_wrong_at = now(),
              mastered = false,
              interval_days = 1,
              next_review_at = now();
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

        insert into public.user_mistakes (user_id, question_id, wrong_count, last_wrong_at, mastered, interval_days, next_review_at)
        values (v_attempt.user_id, r.question_id, 1, now(), false, 1, now())
        on conflict (user_id, question_id) do update
          set wrong_count = public.user_mistakes.wrong_count + 1,
              last_wrong_at = now(),
              mastered = false,
              interval_days = 1,
              next_review_at = now();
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

      insert into public.user_mistakes (user_id, question_id, wrong_count, last_wrong_at, mastered, interval_days, next_review_at)
      values (v_attempt.user_id, r.question_id, 1, now(), false, 1, now())
      on conflict (user_id, question_id) do update
        set wrong_count = public.user_mistakes.wrong_count + 1,
            last_wrong_at = now(),
            mastered = false,
            interval_days = 1,
            next_review_at = now();
    end if;
  end loop;

  -- Spaced repetition: a correct re-attempt on a known mistake doubles
  -- the review interval (capped at 32 days) rather than instantly
  -- "mastering" it — graduates to mastered only once answered correctly
  -- again at the longest interval, so it's been retained over time, not
  -- just gotten right once.
  update public.user_mistakes um
  set
    interval_days = case when um.interval_days >= 32 then um.interval_days else least(um.interval_days * 2, 32) end,
    next_review_at = now() + (case when um.interval_days >= 32 then um.interval_days else least(um.interval_days * 2, 32) end) * interval '1 day',
    mastered = um.interval_days >= 32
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

-- Prioritizes whatever is actually due for review (most overdue first),
-- falling back to soonest-due if fewer than p_limit mistakes are
-- currently due — so choosing to practice ahead of schedule never comes
-- up empty.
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
    order by next_review_at asc, wrong_count desc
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

grant execute on function submit_attempt(uuid) to authenticated;
grant execute on function start_mistake_practice(int) to authenticated;
