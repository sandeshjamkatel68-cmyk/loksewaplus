create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_ne text not null,
  slug text not null unique,
  icon text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger categories_set_updated_at before update on categories for each row execute function set_updated_at();

create table if not exists levels (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories (id) on delete cascade,
  name_en text not null,
  name_ne text not null,
  slug text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, slug)
);
create trigger levels_set_updated_at before update on levels for each row execute function set_updated_at();

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references levels (id) on delete cascade,
  name_en text not null,
  name_ne text not null,
  slug text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (level_id, slug)
);
create trigger subjects_set_updated_at before update on subjects for each row execute function set_updated_at();

create table if not exists topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects (id) on delete cascade,
  name_en text not null,
  name_ne text not null,
  slug text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_id, slug)
);
create trigger topics_set_updated_at before update on topics for each row execute function set_updated_at();

create index if not exists levels_category_id_idx on levels (category_id);
create index if not exists subjects_level_id_idx on subjects (level_id);
create index if not exists topics_subject_id_idx on topics (subject_id);
