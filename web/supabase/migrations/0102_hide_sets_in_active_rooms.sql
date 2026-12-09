-- A set used for a live contest and a set browsed in the practice area
-- were never actually different things - the same question_sets row
-- can be both. That's fine once the contest is over, but while a room
-- is scheduled or live, a student could still open that exact set
-- from Practice and see every question (with the correct answer,
-- since practice review shows it) ahead of or during the contest.
-- Gameplay inside a room never reads question_sets/set_questions
-- directly (useRoomQuestions is staff-only; students get one question
-- at a time off room_events), so tightening these two policies only
-- affects the practice-side path, not the live contest itself.
drop policy if exists question_sets_select on question_sets;
create policy question_sets_select on question_sets for select using (
  is_staff_or_above()
  or (
    status = 'published'
    and not exists (
      select 1 from rooms r where r.set_id = question_sets.id and r.status in ('scheduled', 'live')
    )
  )
);

drop policy if exists set_questions_select on set_questions;
create policy set_questions_select on set_questions for select using (
  is_staff_or_above()
  or exists (
    select 1 from question_sets s
    where s.id = set_id
      and s.status = 'published'
      and not exists (select 1 from rooms r where r.set_id = s.id and r.status in ('scheduled', 'live'))
  )
);
