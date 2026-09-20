-- Found by a cross-user RLS test (two throwaway student accounts):
--   1. profiles_select was `using (true)`: any signed-in user, and even
--      anonymous visitors, could read every user's email, date of birth,
--      phone number and preferences.
--   2. A student could insert a pre-graded attempt (score/percentage/
--      xp_awarded of their choosing), or edit those columns on their own
--      in-progress attempt, and self-award marks on attempt_answers.

-- ---- 1. Profile privacy ------------------------------------------------
-- Other users only ever need a display name, avatar and XP (leaderboard,
-- group chat, room scoreboards). Expose exactly that through a view that
-- runs with the owner's rights, and restrict the table to own row / staff.
create or replace view public_profiles with (security_invoker = false) as
  select
    id,
    first_name,
    last_name,
    avatar_url,
    xp,
    streak_days,
    coalesce(nullif(btrim(concat_ws(' ', first_name, last_name)), ''), 'Aspirant') as display_name
  from profiles;

revoke all on public_profiles from anon, authenticated;
grant select on public_profiles to authenticated;

drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select
  using (id = auth.uid() or is_staff_or_above());

-- ---- 2. Server-owned columns on attempts ------------------------------
-- Scoring is done by submit_attempt() (SECURITY DEFINER, runs as its
-- owner), so anything running as the API roles must not set these.
create or replace function guard_attempt_writes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'in_progress'
       or new.score is not null or new.max_score is not null or new.percentage is not null
       or new.correct_count <> 0 or new.wrong_count <> 0 or new.skipped_count <> 0
       or new.xp_awarded <> 0 or new.submitted_at is not null then
      raise exception 'attempts must start empty and in progress' using errcode = '42501';
    end if;
  else
    if new.user_id is distinct from old.user_id
       or new.set_id is distinct from old.set_id
       or new.room_id is distinct from old.room_id
       or new.status is distinct from old.status
       or new.score is distinct from old.score
       or new.max_score is distinct from old.max_score
       or new.percentage is distinct from old.percentage
       or new.correct_count is distinct from old.correct_count
       or new.wrong_count is distinct from old.wrong_count
       or new.skipped_count is distinct from old.skipped_count
       or new.xp_awarded is distinct from old.xp_awarded
       or new.is_first_attempt is distinct from old.is_first_attempt
       or new.submitted_at is distinct from old.submitted_at then
      raise exception 'attempt scoring fields are server-controlled' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists attempts_guard_writes on attempts;
create trigger attempts_guard_writes before insert or update on attempts
  for each row execute function guard_attempt_writes();

-- ---- 3. Grading columns on attempt_answers ----------------------------
create or replace function guard_attempt_answer_writes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.is_correct is not null or new.marks_awarded is not null or new.graded_by is not null
       or new.ai_suggested_marks is not null or new.ai_feedback is not null
       or new.reviewer_feedback is not null then
      raise exception 'answer grading fields are server-controlled' using errcode = '42501';
    end if;
  else
    if new.attempt_id is distinct from old.attempt_id
       or new.question_id is distinct from old.question_id
       or new.is_correct is distinct from old.is_correct
       or new.marks_awarded is distinct from old.marks_awarded
       or new.graded_by is distinct from old.graded_by
       or new.ai_suggested_marks is distinct from old.ai_suggested_marks
       or new.ai_feedback is distinct from old.ai_feedback
       or new.reviewer_feedback is distinct from old.reviewer_feedback then
      raise exception 'answer grading fields are server-controlled' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists attempt_answers_guard_writes on attempt_answers;
create trigger attempt_answers_guard_writes before insert or update on attempt_answers
  for each row execute function guard_attempt_answer_writes();
