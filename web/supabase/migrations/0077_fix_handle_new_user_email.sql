-- 0075_phone_number.sql rewrote handle_new_user() to add `phone` but
-- accidentally dropped `email` from the insert list (0020_profiles_email.sql),
-- so every signup since then got profiles.email = null. Restore it and
-- backfill any rows that slipped through with a null email in the gap.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, dob, phone, preferred_language)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    nullif(new.raw_user_meta_data ->> 'dob', '')::date,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'ne')
  );
  return new;
end;
$$;

update profiles p set email = u.email from auth.users u where p.id = u.id and p.email is null;
