create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('mcq_single', 'mcq_multi', 'true_false', 'subjective')),
  question_en text not null default '',
  question_ne text not null default '',
  explanation_en text not null default '',
  explanation_ne text not null default '',
  image_url text,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  marks numeric not null default 1,
  negative_marks numeric not null default 0,
  source text,
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published', 'retired')),
  created_by uuid references profiles (id) on delete set null,
  reviewed_by uuid references profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_comment text,
  -- True once both languages have real question text. Full parity
  -- (including every option) is enforced separately by the publish
  -- trigger below, since that needs to inspect child rows too.
  language_parity boolean generated always as (
    length(trim(question_en)) > 0 and length(trim(question_ne)) > 0
  ) stored,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger questions_set_updated_at before update on questions for each row execute function set_updated_at();
create index if not exists questions_status_idx on questions (status);

create table if not exists question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  label text not null check (label in ('A', 'B', 'C', 'D', 'E')),
  text_en text not null default '',
  text_ne text not null default '',
  is_correct boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (question_id, label)
);
create index if not exists question_options_question_id_idx on question_options (question_id);

create table if not exists question_rubrics (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  criterion_en text not null,
  criterion_ne text not null,
  points numeric not null,
  sort_order int not null default 0
);

create table if not exists question_model_answers (
  question_id uuid primary key references questions (id) on delete cascade,
  answer_en text not null default '',
  answer_ne text not null default ''
);

create table if not exists question_topics (
  question_id uuid not null references questions (id) on delete cascade,
  topic_id uuid not null references topics (id) on delete cascade,
  primary key (question_id, topic_id)
);
create index if not exists question_topics_topic_id_idx on question_topics (topic_id);

-- Bilingual publish gate (initialplan.md §3.3): a question can only move
-- to `published` when both languages are filled in on the question AND
-- on every one of its options.
create or replace function check_publish_parity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  incomplete_options int;
begin
  if new.status = 'published' then
    if length(trim(new.question_en)) = 0 or length(trim(new.question_ne)) = 0 then
      raise exception 'Cannot publish question %: question text missing in one language', new.id;
    end if;

    if new.type in ('mcq_single', 'mcq_multi', 'true_false') then
      select count(*) into incomplete_options
      from public.question_options
      where question_id = new.id
        and (length(trim(text_en)) = 0 or length(trim(text_ne)) = 0);

      if incomplete_options > 0 then
        raise exception 'Cannot publish question %: % option(s) missing translation', new.id, incomplete_options;
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger questions_check_publish_parity
  before insert or update of status on questions
  for each row execute function check_publish_parity();
