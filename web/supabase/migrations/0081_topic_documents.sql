-- PDF documents attached to a topic (e.g. a full syllabus-section PDF),
-- separate from question sets. Optionally PIN-gated: a 4-digit code
-- set/reset by admin per document. This is real access control, not
-- just a UI prompt — storage RLS below only allows fetching the file
-- for a user who has actually unlocked it (or staff), via a signed URL
-- generated client-side once that RLS check passes.

create table if not exists topic_documents (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references topics (id) on delete cascade,
  title_en text not null,
  title_ne text not null,
  file_path text not null, -- path within the topic-documents bucket
  pin_hash text, -- null = no PIN required
  status text not null default 'published' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists topic_documents_topic_id_idx on topic_documents (topic_id);
create trigger topic_documents_set_updated_at before update on topic_documents for each row execute function set_updated_at();

alter table topic_documents enable row level security;
-- No direct student access — only through the two RPCs below, which
-- are careful never to return file_path/pin_hash to a non-staff caller
-- except via the signed-URL flow (which needs the unlock row, not a
-- table read).
create policy topic_documents_staff_all on topic_documents for all
  using (is_staff_or_above()) with check (is_staff_or_above());

-- Records that a user has successfully entered a document's PIN (or
-- that it had none) — this, not the PIN itself, is what the storage
-- RLS policy below checks on every file fetch.
create table if not exists topic_document_unlocks (
  document_id uuid not null references topic_documents (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (document_id, user_id)
);
alter table topic_document_unlocks enable row level security;
create policy topic_document_unlocks_own_read on topic_document_unlocks for select
  using (user_id = auth.uid() or is_staff_or_above());

insert into storage.buckets (id, name, public)
values ('topic-documents', 'topic-documents', false)
on conflict (id) do nothing;

create policy topic_documents_storage_staff on storage.objects for all
  using (bucket_id = 'topic-documents' and is_staff_or_above())
  with check (bucket_id = 'topic-documents' and is_staff_or_above());

-- A student can fetch (and therefore sign a URL for) a document's file
-- only once they hold an unlock row for it.
create policy topic_documents_storage_unlocked_read on storage.objects for select
  using (
    bucket_id = 'topic-documents'
    and exists (
      select 1 from topic_documents d
      join topic_document_unlocks u on u.document_id = d.id
      where d.file_path = storage.objects.name and u.user_id = auth.uid()
    )
  );

-- Topics' own list of documents, students included — never exposes
-- file_path or pin_hash, only whether a PIN is needed.
create or replace function list_topic_documents(p_topic_id uuid) returns json
language sql security definer stable set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', id,
    'title_en', title_en,
    'title_ne', title_ne,
    'has_pin', pin_hash is not null
  ) order by created_at), '[]'::json)
  from public.topic_documents
  where topic_id = p_topic_id and status = 'published';
$$;
grant execute on function list_topic_documents(uuid) to authenticated, anon;

-- Verifies the PIN (or passes through if the doc has none) and records
-- the unlock. Returns true/false — never the file itself; the client
-- fetches the file afterward via a signed URL, which only works
-- because the unlock row this just wrote satisfies the storage policy
-- above.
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

  if v_pin_hash is not null and (p_pin is null or crypt(p_pin, v_pin_hash) != v_pin_hash) then
    return false;
  end if;

  insert into public.topic_document_unlocks (document_id, user_id)
  values (p_document_id, auth.uid())
  on conflict (document_id, user_id) do nothing;
  return true;
end;
$$;
grant execute on function unlock_topic_document(uuid, text) to authenticated;

-- Admin: create/update a document's PIN (or clear it) in one call,
-- hashing with the same pgcrypto already used elsewhere in this project.
create or replace function admin_set_topic_document_pin(p_document_id uuid, p_pin text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;
  update public.topic_documents
  set pin_hash = case when p_pin is null or p_pin = '' then null else crypt(p_pin, gen_salt('bf')) end
  where id = p_document_id;
end;
$$;
grant execute on function admin_set_topic_document_pin(uuid, text) to authenticated;
