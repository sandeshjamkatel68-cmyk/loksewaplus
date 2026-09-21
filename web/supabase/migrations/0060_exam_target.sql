-- Study plan: an optional target exam date (+ which category it's for),
-- so the dashboard can show a countdown and a real pace ("X sets left
-- at Y/day") instead of a vague reminder to "keep studying".

alter table profiles add column if not exists target_exam_date date;
alter table profiles add column if not exists target_exam_category_id uuid references categories (id) on delete set null;
