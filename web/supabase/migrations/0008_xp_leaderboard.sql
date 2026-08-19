create table if not exists xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  source text not null check (source in ('attempt', 'streak', 'room_win', 'group_contribution', 'daily_bonus')),
  source_id uuid,
  points int not null,
  created_at timestamptz not null default now()
);
create index if not exists xp_events_user_id_idx on xp_events (user_id);
create index if not exists xp_events_user_id_created_at_idx on xp_events (user_id, created_at);

create table if not exists leaderboard_snapshots (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('global', 'category', 'level', 'institution', 'group')),
  -- null for scope = 'global'; the unique index below coalesces it so
  -- (scope, scope_id, period, user_id) still behaves like a natural key.
  scope_id uuid,
  period text not null check (period in ('daily', 'weekly', 'monthly', 'all_time')),
  user_id uuid not null references profiles (id) on delete cascade,
  xp int not null default 0,
  rank int not null,
  computed_at timestamptz not null default now()
);
create unique index if not exists leaderboard_snapshots_natural_key_idx
  on leaderboard_snapshots (scope, coalesce(scope_id, '00000000-0000-0000-0000-000000000000'), period, user_id);
create index if not exists leaderboard_snapshots_scope_period_idx on leaderboard_snapshots (scope, scope_id, period, rank);
