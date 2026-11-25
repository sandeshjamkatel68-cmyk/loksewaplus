-- The unfiltered random pool could surface dry, highly specific
-- administrative-procedure questions (e.g. "who approves auctioning
-- inventory") as a visitor's very first impression of the product -
-- a bad hook even though it's legitimate real exam content. Restrict
-- the public homepage sample to easy-difficulty questions, which skew
-- toward more broadly recognizable general-knowledge material.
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
      and q.difficulty = 'easy'
      and q.question_en !~* '^(TABLE:|SHAPE:|PASSAGE:|Read the)'
    order by random()
    limit p_limit
  )
  select p.id, p.question_en, o.id, o.label, o.text_en, o.is_correct
  from picked p
  join public.question_options o on o.question_id = p.id
  order by p.id, o.label;
$$;
