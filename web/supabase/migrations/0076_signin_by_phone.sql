-- Sign-in still authenticates by email+password under the hood (no real
-- phone/OTP auth provider configured) — this just resolves a phone
-- number typed on the sign-in form back to the account's email first,
-- client-side, before the normal signInWithPassword call. Callable
-- pre-login (anon), so it's security definer and deliberately returns
-- only the email, nothing else about the account.
create or replace function lookup_email_by_phone(p_phone text)
returns text
language sql
security definer
stable
set search_path = ''
as $$
  select email from public.profiles where phone = p_phone limit 1;
$$;

grant execute on function lookup_email_by_phone(text) to anon, authenticated;
