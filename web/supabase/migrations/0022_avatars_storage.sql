-- Public-read avatar bucket. Upload path convention: <user_id>/<filename>
-- so the RLS policies below can restrict writes to a user's own folder
-- using storage.foldername(name)[1] (the standard Supabase avatar pattern).
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy avatars_public_read on storage.objects for select
  using (bucket_id = 'avatars');

create policy avatars_own_folder_insert on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

create policy avatars_own_folder_update on storage.objects for update
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

create policy avatars_own_folder_delete on storage.objects for delete
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
