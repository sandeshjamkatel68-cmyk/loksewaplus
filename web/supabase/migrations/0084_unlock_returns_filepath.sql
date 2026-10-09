-- unlock_topic_document returned boolean, but topic_documents is
-- staff-only via RLS, so the client had no way to get file_path back
-- to actually sign a URL for the file after a successful unlock. Now
-- returns the file_path itself (and only on success) — security
-- definer lets it read a column RLS would otherwise hide from the
-- caller, released only once the PIN is confirmed correct.
drop function if exists unlock_topic_document(uuid, text);
create or replace function unlock_topic_document(p_document_id uuid, p_pin text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_pin_hash text;
  v_file_path text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select pin_hash, file_path into v_pin_hash, v_file_path
  from public.topic_documents where id = p_document_id and status = 'published';
  if not found then
    return null;
  end if;

  if v_pin_hash is not null and (p_pin is null or extensions.crypt(p_pin, v_pin_hash) != v_pin_hash) then
    return null;
  end if;

  insert into public.topic_document_unlocks (document_id, user_id)
  values (p_document_id, auth.uid())
  on conflict (document_id, user_id) do nothing;
  return v_file_path;
end;
$$;
grant execute on function unlock_topic_document(uuid, text) to authenticated;
