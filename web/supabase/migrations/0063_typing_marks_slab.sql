-- Marks slab straight from the Kharidar syllabus's Computer Skill Test
-- (public/syllabus/kharidar pages 7-9): a 5-minute, 150-word Devanagari
-- typing text worth 2.5 marks and a 5-minute, 200-word English typing
-- text worth 2.5 marks, each graded on "correct words per minute" —
-- (total words typed - wrong words) / 5 — against a fixed step table.
-- This only applies to the 5-minute (300s) run, which is exactly what
-- the official test is. Shorter practice rounds keep the general
-- WPM/XP scoring from 0062 with no marks value.

create or replace function typing_slab_marks(p_lang text, p_correct_wpm numeric)
returns numeric
language sql
immutable
as $$
  select case
    when p_lang = 'ne' then
      case
        when p_correct_wpm < 5 then 0
        when p_correct_wpm < 7.5 then 0.50
        when p_correct_wpm < 10 then 0.75
        when p_correct_wpm < 12.5 then 1.00
        when p_correct_wpm < 15 then 1.25
        when p_correct_wpm < 17.5 then 1.50
        when p_correct_wpm < 20 then 1.75
        when p_correct_wpm < 22.5 then 2.00
        when p_correct_wpm < 25 then 2.25
        else 2.50
      end
    else
      case
        when p_correct_wpm < 6 then 0
        when p_correct_wpm < 9 then 0.50
        when p_correct_wpm < 12 then 0.75
        when p_correct_wpm < 15 then 1.00
        when p_correct_wpm < 18 then 1.25
        when p_correct_wpm < 21 then 1.50
        when p_correct_wpm < 24 then 1.75
        when p_correct_wpm < 27 then 2.00
        when p_correct_wpm < 30 then 2.25
        else 2.50
      end
  end;
$$;

alter table typing_results add column marks numeric(3, 2);
alter table typing_results add column correct_words int;
alter table typing_results add column total_words int;

create or replace function submit_typing_result(
  p_lang text,
  p_duration_seconds int,
  p_target text,
  p_typed text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_chars int;
  v_typed_chars int;
  v_correct_chars int := 0;
  v_incorrect_chars int;
  v_minutes numeric;
  v_gross_wpm int;
  v_net_wpm int;
  v_accuracy numeric;
  v_xp int := 0;
  v_today_xp int;
  v_today_count int;
  v_target_words text[];
  v_typed_words text[];
  v_word_count int;
  v_correct_words int := 0;
  v_total_words int;
  v_correct_wpm numeric;
  v_marks numeric(3, 2);
  i int;
begin
  if v_user_id is null then
    raise exception 'Not signed in';
  end if;
  if p_lang not in ('en', 'ne') then
    raise exception 'Invalid language';
  end if;
  if p_duration_seconds not in (60, 180, 300) then
    raise exception 'Invalid duration';
  end if;

  -- p_typed is never longer than p_target in the client UI (it stops
  -- accepting input at that length), but never trust that from outside.
  v_target_chars := length(p_target);
  v_typed_chars := least(length(p_typed), v_target_chars);
  v_minutes := p_duration_seconds / 60.0;

  for i in 1..v_typed_chars loop
    if substr(p_typed, i, 1) = substr(p_target, i, 1) then
      v_correct_chars := v_correct_chars + 1;
    end if;
  end loop;
  v_incorrect_chars := v_typed_chars - v_correct_chars;

  v_accuracy := case when v_typed_chars > 0 then round(100.0 * v_correct_chars / v_typed_chars, 2) else 0 end;
  v_gross_wpm := round(v_typed_chars / 5.0 / v_minutes);
  v_net_wpm := greatest(0, round(v_correct_chars / 5.0 / v_minutes - v_incorrect_chars / v_minutes));

  -- Word-level scoring, matching the syllabus's own formula exactly:
  -- correct words / minute = (total words typed - wrong words) / 5.
  v_target_words := regexp_split_to_array(trim(both from p_target), '\s+');
  v_typed_words := regexp_split_to_array(trim(both from p_typed), '\s+');
  v_word_count := least(coalesce(array_length(v_typed_words, 1), 0), coalesce(array_length(v_target_words, 1), 0));
  for i in 1..v_word_count loop
    if v_typed_words[i] = v_target_words[i] then
      v_correct_words := v_correct_words + 1;
    end if;
  end loop;
  v_total_words := coalesce(array_length(v_typed_words, 1), 0);

  if p_duration_seconds = 300 then
    v_correct_wpm := v_correct_words / 5.0;
    v_marks := public.typing_slab_marks(p_lang, v_correct_wpm);
  else
    v_marks := null;
  end if;

  -- XP eligibility: enough was actually typed, accuracy wasn't a
  -- throwaway run, and the speed is inside plausible human range (a
  -- pasted answer would spike gross WPM far past this).
  if v_typed_chars >= 20 and v_accuracy >= 80 and v_gross_wpm <= 200 then
    select count(*), coalesce(sum(points), 0)
      into v_today_count, v_today_xp
      from public.xp_events
      where user_id = v_user_id and source = 'typing_test' and created_at >= date_trunc('day', now());

    if v_today_count < 10 then
      -- The 5-minute official-length run rewards XP off the real exam
      -- marks (out of 2.5); shorter practice rounds fall back to the
      -- general net-WPM formula since the marks slab doesn't apply there.
      if v_marks is not null then
        v_xp := round(v_marks / 2.5 * 15)::int;
      else
        v_xp := least(round(v_net_wpm / 4.0)::int, 15);
      end if;
      v_xp := greatest(0, least(v_xp, 1000 - (
        select coalesce(sum(points), 0) from public.xp_events
        where user_id = v_user_id and created_at >= date_trunc('day', now())
      )));
    end if;
  end if;

  insert into public.typing_results (
    user_id, lang, duration_seconds, target_chars, typed_chars, correct_chars,
    gross_wpm, net_wpm, accuracy, xp_awarded, marks, correct_words, total_words
  ) values (
    v_user_id, p_lang, p_duration_seconds, v_target_chars, v_typed_chars, v_correct_chars,
    v_gross_wpm, v_net_wpm, v_accuracy, v_xp, v_marks, v_correct_words, v_total_words
  );

  if v_xp > 0 then
    insert into public.xp_events (user_id, source, points) values (v_user_id, 'typing_test', v_xp);
    update public.profiles set xp = xp + v_xp where id = v_user_id;
  end if;

  return jsonb_build_object(
    'grossWpm', v_gross_wpm,
    'netWpm', v_net_wpm,
    'accuracy', v_accuracy,
    'correctChars', v_correct_chars,
    'incorrectChars', v_incorrect_chars,
    'xpAwarded', v_xp,
    'marks', v_marks,
    'correctWords', v_correct_words,
    'totalWords', v_total_words
  );
end;
$$;

grant execute on function typing_slab_marks(text, numeric) to authenticated;
