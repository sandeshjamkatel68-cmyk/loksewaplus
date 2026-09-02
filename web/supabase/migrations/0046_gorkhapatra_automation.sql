-- Powers the automated daily Gorkhapatra news pull + AI-drafted current-
-- affairs MCQs (web/src/lib/gorkhapatra-pull.ts). AI-drafted questions
-- land as draft/in_review, never auto-published — this flag just lets
-- the admin review queue (web/src/app/admin/current-affairs/page.tsx)
-- show which entries came from the pipeline vs. were hand-authored.
alter table questions add column if not exists ai_generated boolean not null default false;

-- Prevents re-inserting the same article if the pull runs more than
-- once for the same day (manual "pull now" + the scheduled cron both
-- calling the same day's feed).
create unique index if not exists current_affairs_source_url_uidx
  on current_affairs (source_url) where source_url is not null;
