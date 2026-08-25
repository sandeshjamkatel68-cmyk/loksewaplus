-- Lets admins attach a background image to a subject (chapter) or topic
-- (sub-topic) card, e.g. for the Pretest static browsing grid.
alter table subjects add column if not exists image_url text;
alter table topics add column if not exists image_url text;

-- Public-read bucket, staff-only write — same shape as the avatars
-- bucket (0022) but scoped to is_staff_or_above() instead of per-user
-- folders, since these images are shared taxonomy content, not
-- personal uploads.
insert into storage.buckets (id, name, public)
values ('taxonomy-images', 'taxonomy-images', true)
on conflict (id) do nothing;

create policy taxonomy_images_public_read on storage.objects for select
  using (bucket_id = 'taxonomy-images');

create policy taxonomy_images_staff_insert on storage.objects for insert
  with check (bucket_id = 'taxonomy-images' and is_staff_or_above());

create policy taxonomy_images_staff_update on storage.objects for update
  using (bucket_id = 'taxonomy-images' and is_staff_or_above());

create policy taxonomy_images_staff_delete on storage.objects for delete
  using (bucket_id = 'taxonomy-images' and is_staff_or_above());
