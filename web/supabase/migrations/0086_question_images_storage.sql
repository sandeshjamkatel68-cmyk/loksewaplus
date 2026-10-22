-- Lets admins attach a photo to a question (e.g. an IQ pattern-grid
-- puzzle that can't be meaningfully described as text or a simple
-- shape) directly from the admin UI or CSV import, instead of needing
-- to host the image somewhere else first and paste in a URL.
-- Same shape as the taxonomy-images bucket (0042): public-read,
-- staff-only write.
insert into storage.buckets (id, name, public)
values ('question-images', 'question-images', true)
on conflict (id) do nothing;

create policy question_images_public_read on storage.objects for select
  using (bucket_id = 'question-images');

create policy question_images_staff_insert on storage.objects for insert
  with check (bucket_id = 'question-images' and is_staff_or_above());

create policy question_images_staff_update on storage.objects for update
  using (bucket_id = 'question-images' and is_staff_or_above());

create policy question_images_staff_delete on storage.objects for delete
  using (bucket_id = 'question-images' and is_staff_or_above());
