-- Ties each reading-comprehension typing set to a real taxonomy topic,
-- so it can show up as a practice option right where students actually
-- browse for it (e.g. Section Officer > First Paper > English Language
-- Competence Test), instead of only being reachable from the standalone
-- /app/typing page with no relation to the syllabus tree at all.
alter table typing_passage_sets add column topic_id uuid references topics (id) on delete set null;
create index if not exists typing_passage_sets_topic_id_idx on typing_passage_sets (topic_id);

update typing_passage_sets
set topic_id = 'bd84886f-4684-4733-9209-f90283578606'
where topic_id is null;
