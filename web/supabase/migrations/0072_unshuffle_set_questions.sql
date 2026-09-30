-- Lets the "Shuffle questions" admin action be undone. Stores the
-- question order that existed immediately before the last shuffle, as
-- an ordered array of question ids; null when there's nothing to undo
-- (never shuffled, or already undone). One level of undo only -- it's
-- overwritten by the next shuffle, not a full history.
alter table question_sets add column if not exists pre_shuffle_question_order uuid[];
