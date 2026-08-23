-- After wiping all questions/sets, category/level/subject browsing
-- screens kept showing every taxonomy row regardless of whether it had
-- any real content underneath — inviting a tap into "Start Prep" that
-- led to nothing. These views return only categories/levels/subjects
-- that have at least one published set with at least one question
-- actually in it, so browsing UIs can swap the raw table for the view
-- and empty branches disappear on their own instead of needing a
-- manual per-page "is this empty" check.

create or replace view categories_with_content
  with (security_invoker = true) as
select distinct c.*
from categories c
join levels l on l.category_id = c.id
join subjects s on s.level_id = l.id
join question_sets qs on qs.subject_id = s.id
join set_questions sq on sq.set_id = qs.id
where qs.status = 'published' and c.is_active;

create or replace view levels_with_content
  with (security_invoker = true) as
select distinct l.*
from levels l
join subjects s on s.level_id = l.id
join question_sets qs on qs.subject_id = s.id
join set_questions sq on sq.set_id = qs.id
where qs.status = 'published';

create or replace view subjects_with_content
  with (security_invoker = true) as
select distinct s.*
from subjects s
join question_sets qs on qs.subject_id = s.id
join set_questions sq on sq.set_id = qs.id
where qs.status = 'published';

grant select on categories_with_content, levels_with_content, subjects_with_content to anon, authenticated;
