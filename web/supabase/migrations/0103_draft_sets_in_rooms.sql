-- Lets a room run off a set (and questions) that are still in draft -
-- e.g. a fresh contest nobody should be able to find in Practice ahead
-- of time. Two gaps blocked this before: (1) students only ever read
-- question content through the plain `questions` table and the
-- `question_options_public` view, both of which hard-require
-- status = 'published'; (2) nothing ever flipped a draft set back to
-- published once its contest was over, so "after contest finished the
-- set is shown" needs a trigger, not just a one-off admin click.
--
-- The exception below is scoped tight: it only opens up a question
-- while there's a *live* (not merely scheduled) room using its set,
-- and only to users who have actually joined that room as a
-- participant - so a draft question is never guessable by a stranger
-- just because a contest exists, and is invisible again the instant
-- the room ends (at which point it's published anyway, see below).

drop policy if exists questions_select on questions;
create policy questions_select on questions for select using (
  status = 'published'
  or is_staff_or_above()
  or exists (
    select 1 from set_questions sq
    join rooms r on r.set_id = sq.set_id
    join room_participants rp on rp.room_id = r.id
    where sq.question_id = questions.id and r.status = 'live' and rp.user_id = auth.uid()
  )
);

drop view if exists question_options_public;
create view question_options_public as
  select o.id, o.question_id, o.label, o.text_en, o.text_ne, o.sort_order
  from question_options o
  join questions q on q.id = o.question_id
  where q.status = 'published'
     or exists (
       select 1 from set_questions sq
       join rooms r on r.set_id = sq.set_id
       join room_participants rp on rp.room_id = r.id
       where sq.question_id = q.id and r.status = 'live' and rp.user_id = auth.uid()
     );
grant select on question_options_public to anon, authenticated;

-- A room's set (and its questions, if they were drafted together)
-- going from draft to published the moment the room ends, no matter
-- whether that end came from an admin's "End room" click or
-- autopilot_tick() - both just update rooms.status, and this trigger
-- fires on that update either way.
create or replace function publish_set_after_room_ends()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'ended' and old.status <> 'ended' then
    update public.question_sets set status = 'published', published_at = now()
      where id = new.set_id and status = 'draft';
    update public.questions set status = 'published'
      where status = 'draft' and id in (
        select question_id from public.set_questions where set_id = new.set_id
      );
  end if;
  return new;
end;
$$;

drop trigger if exists rooms_publish_set_after_end on rooms;
create trigger rooms_publish_set_after_end
  after update on rooms
  for each row execute function publish_set_after_room_ends();
