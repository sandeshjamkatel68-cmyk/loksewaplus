-- Builds out live_classes (scaffolded in 0011, never wired up: no rows,
-- no queries, no UI) into the real "Live Class" feature -- admin
-- schedules a session with a Google Meet link (created in the admin's
-- own Google Meet/Classroom using their Workspace premium package:
-- larger participant cap, recording, live streaming, attendance --
-- none of that is reimplemented here, the real Meet call is just
-- opened from our site), students see it on a schedule and join.
--
-- Bilingual title/description to match every other content table
-- (categories/notices/study_materials/...) -- the original 0011
-- columns were English-only and never used, so renamed rather than
-- left inconsistent.
alter table live_classes rename column title to title_en;
alter table live_classes rename column description to description_en;
alter table live_classes add column if not exists title_ne text not null default '';
alter table live_classes add column if not exists description_ne text;
alter table live_classes alter column title_ne drop default;

-- Which category this class is for (optional) -- lets it show up
-- tagged/filterable ("Section Officer live class") without forcing a
-- specific level/subject; level_id from 0011 is dropped in favor of
-- this, since a live class is a scheduled event tied to an exam
-- category, not a place in the topic tree the way a question set is.
alter table live_classes drop column if exists level_id;
alter table live_classes add column if not exists category_id uuid references categories (id) on delete set null;

-- A recording link an admin can add after the class ends, for students
-- who couldn't make it live -- the actual recording still lives in
-- Google Drive/Meet (from the premium package), this just links to it.
alter table live_classes add column if not exists recording_url text;

create index if not exists live_classes_starts_at_idx on live_classes (starts_at);
create index if not exists live_classes_status_idx on live_classes (status);

-- One row per student who clicked "Join" -- lets an admin see who
-- actually showed intent to attend, without needing Meet's own
-- attendance report (which only the class host sees inside Meet).
create table if not exists live_class_joins (
  live_class_id uuid not null references live_classes (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (live_class_id, user_id)
);
create index if not exists live_class_joins_class_idx on live_class_joins (live_class_id);

alter table live_class_joins enable row level security;
create policy live_class_joins_insert_own on live_class_joins for insert with check (user_id = auth.uid());
create policy live_class_joins_select_own on live_class_joins for select using (user_id = auth.uid() or is_staff_or_above());
