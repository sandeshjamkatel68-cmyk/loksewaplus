-- Extends the taxonomy background-image feature (0042, subjects/topics)
-- up to the top-level category cards on /app/exams.
alter table categories add column if not exists image_url text;
