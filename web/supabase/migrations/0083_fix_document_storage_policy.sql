-- The storage RLS policy's subquery joined topic_documents directly,
-- but that table's only policy restricts it to staff — so for any
-- student, RLS made topic_documents look empty *inside that subquery
-- too*, and the EXISTS always evaluated false regardless of a real
-- unlock row. A SECURITY DEFINER function bypasses that correctly,
-- same pattern as every other cross-table permission check in this
-- project (is_staff_or_above(), etc.).
create or replace function has_unlocked_topic_document(p_file_path text) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.topic_documents d
    join public.topic_document_unlocks u on u.document_id = d.id
    where d.file_path = p_file_path and u.user_id = auth.uid()
  );
$$;
grant execute on function has_unlocked_topic_document(text) to authenticated;

drop policy if exists topic_documents_storage_unlocked_read on storage.objects;
create policy topic_documents_storage_unlocked_read on storage.objects for select
  using (bucket_id = 'topic-documents' and has_unlocked_topic_document(storage.objects.name));
