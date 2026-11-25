-- Co-admins (role 'staff') can create/edit sets and taxonomy nodes, but
-- only an admin may delete them, and a co-admin publishing a set must
-- go through admin approval instead of publishing directly. The old
-- "for all" RLS policies granted reviewer/staff full delete rights at
-- the database level regardless of what the UI showed, so this closes
-- that gap at the source rather than relying on hidden buttons.

alter table question_sets drop constraint question_sets_status_check;
alter table question_sets add constraint question_sets_status_check
  check (status in ('draft', 'pending_review', 'published', 'archived'));

-- A co-admin may move a set into pending_review (submit for approval)
-- or back to draft/archived, but only an admin can move it into
-- published. Enforced server-side so this holds even if the UI is
-- bypassed directly against the API.
create or replace function enforce_set_publish_approval()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and old.status <> 'published' and not is_admin() then
    raise exception 'Only an admin can publish a set. Submit it for review instead.';
  end if;
  return new;
end;
$$;

drop trigger if exists question_sets_publish_approval on question_sets;
create trigger question_sets_publish_approval
  before update on question_sets
  for each row
  when (new.status is distinct from old.status)
  execute function enforce_set_publish_approval();

drop policy if exists question_sets_write on question_sets;
create policy question_sets_insert on question_sets for insert with check (is_staff_or_above());
create policy question_sets_update on question_sets for update using (is_staff_or_above()) with check (is_staff_or_above());
create policy question_sets_delete on question_sets for delete using (is_admin());

drop policy if exists categories_write on categories;
create policy categories_insert on categories for insert with check (is_reviewer_or_above());
create policy categories_update on categories for update using (is_reviewer_or_above()) with check (is_reviewer_or_above());
create policy categories_delete on categories for delete using (is_admin());

drop policy if exists levels_write on levels;
create policy levels_insert on levels for insert with check (is_reviewer_or_above());
create policy levels_update on levels for update using (is_reviewer_or_above()) with check (is_reviewer_or_above());
create policy levels_delete on levels for delete using (is_admin());

drop policy if exists subjects_write on subjects;
create policy subjects_insert on subjects for insert with check (is_reviewer_or_above());
create policy subjects_update on subjects for update using (is_reviewer_or_above()) with check (is_reviewer_or_above());
create policy subjects_delete on subjects for delete using (is_admin());

drop policy if exists topics_write on topics;
create policy topics_insert on topics for insert with check (is_reviewer_or_above());
create policy topics_update on topics for update using (is_reviewer_or_above()) with check (is_reviewer_or_above());
create policy topics_delete on topics for delete using (is_admin());
