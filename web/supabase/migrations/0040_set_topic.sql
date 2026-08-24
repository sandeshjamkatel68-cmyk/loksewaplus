-- Sets used to attach only to a Subject, sharing one flat set_number
-- sequence across the whole subject. Real syllabi group practice sets
-- per Topic within a chapter/subject (e.g. "Set 1.1.1" under topic
-- "World Geography", "Set 1.2.1" under topic "Nepal Geography") — add
-- a nullable topic_id so sets can optionally scope to one topic.
-- Nullable and additive: existing sets keep topic_id = null and keep
-- working exactly as before, grouped flat under their subject.
alter table question_sets add column if not exists topic_id uuid references topics (id) on delete set null;
create index if not exists question_sets_topic_id_idx on question_sets (topic_id);
