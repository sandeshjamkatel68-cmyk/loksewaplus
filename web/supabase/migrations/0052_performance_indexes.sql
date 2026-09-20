-- Sets are looked up by subject_id (about a third of published sets have no
-- topic_id) for browse pages, sibling navigation and set counts, but only
-- topic_id had an index. Composite (parent, status) matches those queries,
-- which always filter on status = 'published'.
create index if not exists question_sets_subject_status_idx on question_sets (subject_id, status);
create index if not exists question_sets_topic_status_idx on question_sets (topic_id, status);

-- Attempt history / progress page: a user's finished attempts, newest first.
create index if not exists attempts_user_submitted_idx on attempts (user_id, submitted_at desc);

-- "Continue where you left off" and resume lookups: a user's in-progress attempts.
create index if not exists attempts_user_status_started_idx on attempts (user_id, status, started_at desc);

-- Performance comparison on the result page averages other users' finished
-- attempts for one set.
create index if not exists attempts_set_status_idx on attempts (set_id, status);
