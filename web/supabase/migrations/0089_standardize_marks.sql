-- Standardize every question to the real Loksewa marking scheme: 2 marks
-- per question, -0.5 for a wrong answer (25% of the question's marks).
-- Column defaults are also updated so every future insert path (admin
-- forms, CSV import) lands on this scheme unless explicitly overridden.

update public.questions
set marks = 2
where marks is distinct from 2;

update public.questions
set negative_marks = 0.5
where negative_marks is distinct from 0.5;

alter table public.questions
  alter column marks set default 2,
  alter column negative_marks set default 0.5;

-- question_sets.total_marks is a cached sum of its questions' marks -
-- recompute it now that every question's marks value just changed.
update public.question_sets qs
set total_marks = coalesce((
  select sum(coalesce(sq.marks_override, q.marks))
  from public.set_questions sq
  join public.questions q on q.id = sq.question_id
  where sq.set_id = qs.id
), 0);
