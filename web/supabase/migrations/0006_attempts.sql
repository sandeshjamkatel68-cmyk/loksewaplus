create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  set_id uuid references question_sets (id) on delete set null,
  room_id uuid, -- FK to rooms added in 0010, once that table exists
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  duration_taken_seconds int,
  score numeric,
  max_score numeric,
  percentage numeric,
  correct_count int not null default 0,
  wrong_count int not null default 0,
  skipped_count int not null default 0,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'evaluated', 'abandoned')),
  xp_awarded int not null default 0,
  is_first_attempt boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger attempts_set_updated_at before update on attempts for each row execute function set_updated_at();
create index if not exists attempts_user_id_idx on attempts (user_id);
create index if not exists attempts_set_id_idx on attempts (set_id);

create table if not exists attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references attempts (id) on delete cascade,
  -- Deliberately ON DELETE RESTRICT: once a question has been served in a
  -- real attempt, it can never be hard-deleted — only retired (§3.3).
  question_id uuid not null references questions (id) on delete restrict,
  selected_option_ids uuid[] not null default '{}',
  subjective_answer text,
  is_correct boolean,
  marks_awarded numeric,
  is_bookmarked boolean not null default false,
  time_spent_seconds int not null default 0,
  graded_by uuid references profiles (id) on delete set null,
  ai_suggested_marks numeric,
  ai_feedback text,
  reviewer_feedback text,
  created_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);
create index if not exists attempt_answers_attempt_id_idx on attempt_answers (attempt_id);
create index if not exists attempt_answers_question_id_idx on attempt_answers (question_id);
