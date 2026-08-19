create table if not exists study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  avatar_url text,
  owner_id uuid not null references profiles (id) on delete cascade,
  join_code text not null unique,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  member_limit int not null default 50,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger study_groups_set_updated_at before update on study_groups for each row execute function set_updated_at();

create table if not exists group_members (
  group_id uuid not null references study_groups (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user_id_idx on group_members (user_id);

create table if not exists group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references study_groups (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  body text,
  attachment_url text,
  reply_to_id uuid references group_messages (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists group_messages_group_id_created_at_idx on group_messages (group_id, created_at);

create table if not exists group_resources (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references study_groups (id) on delete cascade,
  uploaded_by uuid not null references profiles (id) on delete cascade,
  title text not null,
  file_url text not null,
  file_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);
create index if not exists group_resources_group_id_idx on group_resources (group_id);

create table if not exists group_shared_questions (
  group_id uuid not null references study_groups (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  shared_by uuid not null references profiles (id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  primary key (group_id, question_id, shared_by)
);
