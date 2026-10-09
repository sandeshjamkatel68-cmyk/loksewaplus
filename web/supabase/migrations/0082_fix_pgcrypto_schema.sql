-- 0081 called crypt()/gen_salt() unqualified under set search_path = '',
-- which only resolves functions in explicitly-schema-qualified calls or
-- schemas on the path — pgcrypto lives in the "extensions" schema on
-- this project, not public, so both calls failed at runtime (CREATE
-- FUNCTION doesn't validate function bodies, so this wasn't caught
-- until actually invoked and tested).
create or replace function unlock_topic_document(p_document_id uuid, p_pin text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_pin_hash text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select pin_hash into v_pin_hash from public.topic_documents where id = p_document_id and status = 'published';
  if not found then
    return false;
  end if;

  if v_pin_hash is not null and (p_pin is null or extensions.crypt(p_pin, v_pin_hash) != v_pin_hash) then
    return false;
  end if;

  insert into public.topic_document_unlocks (document_id, user_id)
  values (p_document_id, auth.uid())
  on conflict (document_id, user_id) do nothing;
  return true;
end;
$$;

create or replace function admin_set_topic_document_pin(p_document_id uuid, p_pin text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;
  update public.topic_documents
  set pin_hash = case when p_pin is null or p_pin = '' then null else extensions.crypt(p_pin, extensions.gen_salt('bf')) end
  where id = p_document_id;
end;
$$;
