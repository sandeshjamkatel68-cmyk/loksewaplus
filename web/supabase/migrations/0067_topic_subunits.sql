-- Topics can now nest one level deep (e.g. Kharidar's "1. Solar System
-- and Geography" splits into its real syllabus sub-units "1.1 Solar
-- System and Earth", "1.2 Geography of the World", "1.3 Geography of
-- Nepal"). A parent topic has no sets of its own — question_sets.topic_id
-- always points at a leaf topic — the browsing UI rolls child set
-- counts back up to the parent card.
alter table topics add column if not exists parent_topic_id uuid references topics (id) on delete cascade;
create index if not exists topics_parent_topic_id_idx on topics (parent_topic_id);
