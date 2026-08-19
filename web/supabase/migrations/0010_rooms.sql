create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ne text not null,
  set_id uuid not null references question_sets (id) on delete restrict,
  host_id uuid not null references profiles (id) on delete cascade,
  scheduled_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'ended', 'cancelled')),
  question_duration_seconds int not null default 30,
  max_participants int,
  access text not null default 'public' check (access in ('public', 'invite', 'institution')),
  join_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger rooms_set_updated_at before update on rooms for each row execute function set_updated_at();
create index if not exists rooms_status_idx on rooms (status);

alter table attempts
  add constraint attempts_room_id_fkey foreign key (room_id) references rooms (id) on delete set null;

create table if not exists room_participants (
  room_id uuid not null references rooms (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  score numeric not null default 0,
  rank int,
  finished_at timestamptz,
  primary key (room_id, user_id)
);
create index if not exists room_participants_room_id_score_idx on room_participants (room_id, score desc);

create table if not exists room_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  type text not null check (type in ('question_shown', 'answers_locked', 'leaderboard_update', 'ended')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists room_events_room_id_created_at_idx on room_events (room_id, created_at);
