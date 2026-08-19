-- Extensions
create extension if not exists pgcrypto;

-- Shared updated_at trigger, reused by every table below.
create or replace function set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
