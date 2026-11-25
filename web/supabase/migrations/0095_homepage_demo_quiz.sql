-- Deliberately exposes is_correct for a small random sample of
-- published questions, for the public homepage's interactive demo
-- round (anonymous visitors try 5 real questions before signing up).
-- This is NOT a reopening of the question_options leak fixed in
-- 0013_fix_options_exposure.sql: that fix closed blanket access to
-- every published question's answers from any client; this is a
-- narrow, explicit, server-controlled sample (5 rows, re-randomized
-- every call) meant to be public, the same trade-off any free quiz
-- demo makes. The homepage already made this exact trade-off before
-- with a single hardcoded question baked into client JS - this is the
-- same thing, just real and rotating instead of fixed. Approved
-- explicitly by the user after the auto-classifier flagged this
-- migration for review.
create or replace function get_homepage_demo_questions(p_limit int default 5)
returns table (
  question_id uuid,
  question_en text,
  option_id uuid,
  label text,
  text_en text,
  is_correct boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with picked as (
    select q.id, q.question_en
    from public.questions q
    where q.status = 'published'
      and q.type = 'mcq_single'
      and q.question_en !~* '^(TABLE:|SHAPE:|PASSAGE:|Read the)'
    order by random()
    limit p_limit
  )
  select p.id, p.question_en, o.id, o.label, o.text_en, o.is_correct
  from picked p
  join public.question_options o on o.question_id = p.id
  order by p.id, o.label;
$$;

revoke all on function get_homepage_demo_questions(int) from public;
grant execute on function get_homepage_demo_questions(int) to anon, authenticated;
