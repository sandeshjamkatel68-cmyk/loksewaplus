create table if not exists user_mistakes (
  user_id uuid not null references profiles (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  wrong_count int not null default 1,
  last_wrong_at timestamptz not null default now(),
  mastered boolean not null default false,
  primary key (user_id, question_id)
);
create index if not exists user_mistakes_user_id_idx on user_mistakes (user_id);

create table if not exists user_bookmarks (
  user_id uuid not null references profiles (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index if not exists user_bookmarks_user_id_idx on user_bookmarks (user_id);
