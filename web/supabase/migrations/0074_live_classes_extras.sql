-- Adds a thumbnail image per live class and records which
-- browser/platform each join came from (best-effort context alongside
-- the join_url click -- the actual in-meeting join/leave times and
-- duration are tracked by Google Meet itself, part of the Workspace
-- premium plan's own attendance report; we only ever see "clicked
-- Join," never how long they stayed in the external call).
alter table live_classes add column if not exists thumbnail_url text;
alter table live_class_joins add column if not exists user_agent text;

-- Public-read bucket, staff-only write -- same shape as taxonomy-images (0042).
insert into storage.buckets (id, name, public)
values ('live-class-thumbnails', 'live-class-thumbnails', true)
on conflict (id) do nothing;

create policy live_class_thumbnails_public_read on storage.objects for select
  using (bucket_id = 'live-class-thumbnails');

create policy live_class_thumbnails_staff_insert on storage.objects for insert
  with check (bucket_id = 'live-class-thumbnails' and is_staff_or_above());

create policy live_class_thumbnails_staff_update on storage.objects for update
  using (bucket_id = 'live-class-thumbnails' and is_staff_or_above());

create policy live_class_thumbnails_staff_delete on storage.objects for delete
  using (bucket_id = 'live-class-thumbnails' and is_staff_or_above());
