-- Fix: question_options_select previously allowed anyone to read a
-- published question's options directly from the base table — which
-- includes is_correct. RLS filters rows, not columns, so the earlier
-- "or published" clause leaked answers to any authenticated student
-- who queried the table directly instead of going through the app.
--
-- Fix: the base table is now staff-only. Everyone else must go through
-- question_options_public, which is redefined as a security-definer-style
-- view (security_invoker = false, the default) so it can read the base
-- table on the caller's behalf while never selecting is_correct at all.

drop policy if exists question_options_select on question_options;
create policy question_options_select on question_options for select using (is_staff_or_above());

drop view if exists question_options_public;
create view question_options_public as
  select o.id, o.question_id, o.label, o.text_en, o.text_ne, o.sort_order
  from question_options o
  join questions q on q.id = o.question_id
  where q.status = 'published';

grant select on question_options_public to anon, authenticated;
