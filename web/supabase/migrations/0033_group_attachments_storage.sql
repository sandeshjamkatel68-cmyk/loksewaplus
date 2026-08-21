-- group_messages.attachment_url already existed in the schema but
-- nothing ever wrote to it or rendered it — no storage bucket, no
-- upload path, no UI. Mirrors the avatars bucket pattern (0022):
-- public bucket, but write access is still gated to real group
-- members via the same is_group_member() helper the rest of the
-- groups feature already uses. Upload path convention:
-- <group_id>/<uuid>-<filename>, so RLS can check membership from the
-- first path segment.

insert into storage.buckets (id, name, public)
values ('group-attachments', 'group-attachments', true)
on conflict (id) do nothing;

create policy group_attachments_public_read on storage.objects for select
  using (bucket_id = 'group-attachments');

create policy group_attachments_member_insert on storage.objects for insert
  with check (
    bucket_id = 'group-attachments'
    and is_group_member((storage.foldername(name))[1]::uuid)
  );

create policy group_attachments_member_delete on storage.objects for delete
  using (
    bucket_id = 'group-attachments'
    and is_group_member((storage.foldername(name))[1]::uuid)
  );
