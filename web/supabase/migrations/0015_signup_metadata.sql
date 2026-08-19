-- Extend handle_new_user() (0002_identity.sql) to also capture dob and
-- preferred_language from the signup form, not just names.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name, dob, preferred_language)
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    nullif(new.raw_user_meta_data ->> 'dob', '')::date,
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'ne')
  );
  return new;
end;
$$;
