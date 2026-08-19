create table if not exists notices (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ne text not null,
  body_en text,
  body_ne text,
  priority text not null default 'normal' check (priority in ('normal', 'high')),
  audience text not null default 'all' check (audience in ('all', 'level', 'institution')),
  publish_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger notices_set_updated_at before update on notices for each row execute function set_updated_at();

create table if not exists notice_reads (
  notice_id uuid not null references notices (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

create table if not exists current_affairs (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ne text not null,
  body_en text,
  body_ne text,
  event_date date not null,
  tags text[] not null default '{}',
  source_url text,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger current_affairs_set_updated_at before update on current_affairs for each row execute function set_updated_at();
create index if not exists current_affairs_event_date_idx on current_affairs (event_date desc);

create table if not exists live_classes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  instructor text,
  starts_at timestamptz not null,
  duration_minutes int not null default 60,
  join_url text,
  level_id uuid references levels (id) on delete set null,
  access text not null default 'free' check (access in ('free', 'premium')),
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'ended', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger live_classes_set_updated_at before update on live_classes for each row execute function set_updated_at();

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  deep_link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_id_created_at_idx on notifications (user_id, created_at desc);

create table if not exists push_tokens (
  user_id uuid not null references profiles (id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('android', 'ios', 'web')),
  last_seen_at timestamptz not null default now(),
  primary key (user_id, token)
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  comment text,
  ip text,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_entity_idx on audit_logs (entity_type, entity_id);
create index if not exists audit_logs_created_at_idx on audit_logs (created_at desc);

create table if not exists import_jobs (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid not null references profiles (id) on delete cascade,
  filename text not null,
  file_url text,
  row_count int,
  success_count int,
  error_count int,
  created_taxonomy jsonb,
  status text not null default 'pending' check (status in ('pending', 'validating', 'committing', 'complete', 'failed')),
  error_report_url text,
  created_at timestamptz not null default now()
);

create table if not exists feature_flags (
  key text primary key,
  enabled boolean not null default false,
  rollout_percent int not null default 0 check (rollout_percent between 0 and 100),
  description text
);
