-- Students had no way to flag a wrong answer, a typo, or an unclear
-- question anywhere they actually encounter one (quiz play, review,
-- mistake bank, current affairs/gorkhapatra teasers) — the only path
-- was emailing support, which nobody does for a single bad question.
create table if not exists question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  reported_by uuid not null references profiles (id) on delete cascade,
  reason text not null check (reason in ('wrong_answer', 'unclear', 'typo', 'duplicate', 'other')),
  message text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references profiles (id) on delete set null,
  reviewed_at timestamptz
);
create index if not exists question_reports_question_id_idx on question_reports (question_id);
create index if not exists question_reports_status_idx on question_reports (status);

alter table question_reports enable row level security;

-- A student can file a report and see their own; only staff can see
-- and act on the full queue.
create policy question_reports_insert on question_reports for insert
  with check (reported_by = auth.uid() and length(coalesce(message, '')) <= 2000);
create policy question_reports_select_own on question_reports for select
  using (reported_by = auth.uid() or is_staff_or_above());
create policy question_reports_update on question_reports for update
  using (is_staff_or_above()) with check (is_staff_or_above());
