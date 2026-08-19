-- The admin Users screen needs to show email addresses, but `profiles`
-- has none (email lives in auth.users, which normal client queries
-- can't reach without the service-role key — deliberately not wired).
-- Denormalizing email onto profiles at signup time is the standard fix
-- and doesn't need that key: the trigger already runs with access to
-- `new.email` from auth.users.

alter table profiles add column if not exists email text;

-- Backfill existing rows (this migration itself runs as the SQL Editor's
-- elevated role, which can read auth.users directly — client code never can).
update profiles p set email = u.email from auth.users u where p.id = u.id and p.email is null;

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, dob, preferred_language)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    nullif(new.raw_user_meta_data ->> 'dob', '')::date,
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'ne')
  );
  return new;
end;
$$;
