-- Lets admins tag an existing question_set as a real past Loksewa exam
-- paper (which service/exam it's from + which year) instead of building a
-- parallel content system. The play/timer/result flow already works
-- unmodified for any set with a duration — this is pure provenance
-- metadata that a new browsing page groups by.
alter table question_sets add column if not exists exam_year int;
alter table question_sets add column if not exists exam_body text;

create index if not exists question_sets_exam_papers_idx
  on question_sets (exam_body, exam_year desc)
  where exam_body is not null;
