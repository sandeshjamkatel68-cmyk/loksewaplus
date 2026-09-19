-- Optional note an admin writes when resolving/dismissing a report —
-- shown back to the reporting user via the notifications table, which
-- already existed in the schema but had nothing writing to it.
alter table question_reports add column admin_response text;

-- Let staff/reviewer/admin insert a notification for any user (needed
-- to notify the *reporter*, who isn't the one running this mutation).
-- Users can only read/update their own notifications — no insert
-- policy for them, since notifications are only ever written by the
-- system/staff side.
create policy notifications_staff_insert on notifications for insert
  with check (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'reviewer', 'admin'))
  );
