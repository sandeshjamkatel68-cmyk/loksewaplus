create table if not exists question_sets (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ne text not null,
  slug text not null unique,
  category_id uuid references categories (id) on delete set null,
  level_id uuid references levels (id) on delete set null,
  subject_id uuid references subjects (id) on delete set null,
  set_number text,
  description_en text,
  description_ne text,
  duration_seconds int not null default 0,
  total_marks numeric not null default 0,
  pass_percentage numeric not null default 40,
  mode text not null default 'practice' check (mode in ('practice', 'mock', 'daily', 'room')),
  access text not null default 'free' check (access in ('free', 'premium')),
  shuffle_questions boolean not null default true,
  shuffle_options boolean not null default true,
  show_answer_mode text not null default 'after_submit' check (show_answer_mode in ('immediate', 'after_submit')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger question_sets_set_updated_at before update on question_sets for each row execute function set_updated_at();
create index if not exists question_sets_status_idx on question_sets (status);

create table if not exists set_questions (
  set_id uuid not null references question_sets (id) on delete cascade,
  question_id uuid not null references questions (id) on delete restrict,
  sort_order int not null default 0,
  marks_override numeric,
  primary key (set_id, question_id)
);
create index if not exists set_questions_question_id_idx on set_questions (question_id);
