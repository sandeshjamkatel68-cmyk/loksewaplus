-- Institutions (coaching centres, Phase 4 per spec — created early since
-- profiles.institution_id references it).
create table if not exists institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  owner_id uuid, -- FK to profiles added below, once profiles exists
  logo_url text,
  seat_limit int,
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger institutions_set_updated_at
  before update on institutions
  for each row execute function set_updated_at();

-- Profiles: 1:1 with auth.users, created by trigger on signup.
create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text,
  last_name text,
  dob date,
  phone text,
  avatar_url text,
  preferred_language text not null default 'ne' check (preferred_language in ('ne', 'en')),
  role text not null default 'student' check (role in ('student', 'staff', 'reviewer', 'admin')),
  institution_id uuid references institutions (id) on delete set null,
  xp int not null default 0,
  streak_days int not null default 0,
  last_active_date date,
  onboarding_complete boolean not null default false,
  status text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table institutions
  add constraint institutions_owner_id_fkey foreign key (owner_id) references profiles (id) on delete set null;

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

-- Auto-create a profile row whenever a new auth.users row appears.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
