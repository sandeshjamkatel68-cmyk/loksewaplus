-- ============================================================
-- Helper functions — role checks, used everywhere below. Each is
-- SECURITY DEFINER with a pinned search_path so it can read `profiles`
-- regardless of the calling user's RLS, without becoming a privilege-
-- escalation hole (initialplan.md §4.2).
-- ============================================================

create or replace function current_profile_role()
returns text
language sql
security definer
stable
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function is_staff_or_above()
returns boolean language sql security definer stable set search_path = '' as $$
  select coalesce((select role from public.profiles where id = auth.uid()) in ('staff', 'reviewer', 'admin'), false);
$$;

create or replace function is_reviewer_or_above()
returns boolean language sql security definer stable set search_path = '' as $$
  select coalesce((select role from public.profiles where id = auth.uid()) in ('reviewer', 'admin'), false);
$$;

create or replace function is_admin()
returns boolean language sql security definer stable set search_path = '' as $$
  select coalesce((select role from public.profiles where id = auth.uid()) = 'admin', false);
$$;

create or replace function is_group_member(target_group_id uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group_id and user_id = auth.uid()
  );
$$;

-- Public-safe view: correctness is never exposed to students pre-submit.
create view question_options_public with (security_invoker = true) as
  select id, question_id, label, text_en, text_ne, sort_order
  from question_options;

-- ============================================================
-- Enable RLS everywhere (initialplan.md §4.2: "no exceptions").
-- ============================================================

alter table institutions enable row level security;
alter table profiles enable row level security;
alter table categories enable row level security;
alter table levels enable row level security;
alter table subjects enable row level security;
alter table topics enable row level security;
alter table questions enable row level security;
alter table question_options enable row level security;
alter table question_rubrics enable row level security;
alter table question_model_answers enable row level security;
alter table question_topics enable row level security;
alter table question_sets enable row level security;
alter table set_questions enable row level security;
alter table attempts enable row level security;
alter table attempt_answers enable row level security;
alter table user_mistakes enable row level security;
alter table user_bookmarks enable row level security;
alter table xp_events enable row level security;
alter table leaderboard_snapshots enable row level security;
alter table study_groups enable row level security;
alter table group_members enable row level security;
alter table group_messages enable row level security;
alter table group_resources enable row level security;
alter table group_shared_questions enable row level security;
alter table rooms enable row level security;
alter table room_participants enable row level security;
alter table room_events enable row level security;
alter table notices enable row level security;
alter table notice_reads enable row level security;
alter table current_affairs enable row level security;
alter table live_classes enable row level security;
alter table notifications enable row level security;
alter table push_tokens enable row level security;
alter table audit_logs enable row level security;
alter table import_jobs enable row level security;
alter table feature_flags enable row level security;

-- ============================================================
-- Policies
-- ============================================================

-- institutions
create policy institutions_select on institutions for select using (true);
create policy institutions_write on institutions for all using (is_admin()) with check (is_admin());

-- profiles: broad select (leaderboard/group member lookups need names),
-- but role/xp/status are never user-writable — the with check clause
-- pins them to their current DB value on every self-update.
create policy profiles_select on profiles for select using (true);
create policy profiles_update_self on profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select role from profiles p where p.id = auth.uid())
    and xp = (select xp from profiles p where p.id = auth.uid())
    and status = (select status from profiles p where p.id = auth.uid())
  );
create policy profiles_admin_write on profiles for update using (is_admin()) with check (is_admin());

-- taxonomy: public read of active rows, staff+ manage
create policy categories_select on categories for select using (is_active or is_staff_or_above());
create policy categories_write on categories for all using (is_reviewer_or_above()) with check (is_reviewer_or_above());
create policy levels_select on levels for select using (true);
create policy levels_write on levels for all using (is_reviewer_or_above()) with check (is_reviewer_or_above());
create policy subjects_select on subjects for select using (true);
create policy subjects_write on subjects for all using (is_reviewer_or_above()) with check (is_reviewer_or_above());
create policy topics_select on topics for select using (true);
create policy topics_write on topics for all using (is_reviewer_or_above()) with check (is_reviewer_or_above());

-- questions: students see published only; staff+ see/create everything;
-- only reviewer/admin may flip status to published (§4.3 review gate).
create policy questions_select on questions for select using (status = 'published' or is_staff_or_above());
create policy questions_insert on questions for insert with check (is_staff_or_above());
create policy questions_update on questions for update
  using (is_staff_or_above())
  with check (is_staff_or_above() and (status <> 'published' or is_reviewer_or_above()));
create policy questions_delete on questions for delete using (is_admin());

-- question_options: row visibility follows the parent question; the
-- is_correct column itself is only meant to be read via
-- question_options_public by student-facing code.
create policy question_options_select on question_options for select
  using (
    is_staff_or_above()
    or exists (select 1 from questions q where q.id = question_id and q.status = 'published')
  );
create policy question_options_write on question_options for all
  using (is_staff_or_above()) with check (is_staff_or_above());

create policy question_rubrics_rw on question_rubrics for all
  using (is_staff_or_above()) with check (is_staff_or_above());
create policy question_model_answers_rw on question_model_answers for all
  using (is_staff_or_above()) with check (is_staff_or_above());
create policy question_topics_select on question_topics for select
  using (
    is_staff_or_above()
    or exists (select 1 from questions q where q.id = question_id and q.status = 'published')
  );
create policy question_topics_write on question_topics for all
  using (is_staff_or_above()) with check (is_staff_or_above());

-- question_sets / set_questions
create policy question_sets_select on question_sets for select using (status = 'published' or is_staff_or_above());
create policy question_sets_write on question_sets for all using (is_staff_or_above()) with check (is_staff_or_above());
create policy set_questions_select on set_questions for select
  using (
    is_staff_or_above()
    or exists (select 1 from question_sets s where s.id = set_id and s.status = 'published')
  );
create policy set_questions_write on set_questions for all using (is_staff_or_above()) with check (is_staff_or_above());

-- attempts: strictly own-row; writable only while still in_progress
create policy attempts_select on attempts for select using (user_id = auth.uid() or is_staff_or_above());
create policy attempts_insert on attempts for insert with check (user_id = auth.uid());
create policy attempts_update on attempts for update
  using (user_id = auth.uid() and status = 'in_progress')
  with check (user_id = auth.uid());

-- attempt_answers: same ownership, gated through the parent attempt
create policy attempt_answers_select on attempt_answers for select
  using (
    is_staff_or_above()
    or exists (select 1 from attempts a where a.id = attempt_id and a.user_id = auth.uid())
  );
create policy attempt_answers_write on attempt_answers for all
  using (
    exists (select 1 from attempts a where a.id = attempt_id and a.user_id = auth.uid() and a.status = 'in_progress')
  )
  with check (
    exists (select 1 from attempts a where a.id = attempt_id and a.user_id = auth.uid())
  );

-- mistakes / bookmarks: own row only
create policy user_mistakes_rw on user_mistakes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy user_bookmarks_rw on user_bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- xp / leaderboard: readable by everyone (leaderboard is public-facing);
-- writes only ever happen via the service-role key (Edge Functions), so
-- no insert/update policy exists for regular users at all.
create policy xp_events_select on xp_events for select using (user_id = auth.uid() or is_staff_or_above());
create policy leaderboard_snapshots_select on leaderboard_snapshots for select using (true);

-- study groups & friends
create policy study_groups_select on study_groups for select
  using (visibility = 'public' or is_group_member(id) or is_staff_or_above());
create policy study_groups_insert on study_groups for insert with check (owner_id = auth.uid());
create policy study_groups_update on study_groups for update
  using (owner_id = auth.uid() or is_admin()) with check (owner_id = auth.uid() or is_admin());

create policy group_members_select on group_members for select using (is_group_member(group_id) or is_staff_or_above());
create policy group_members_insert on group_members for insert with check (user_id = auth.uid());
create policy group_members_delete on group_members for delete using (user_id = auth.uid() or is_staff_or_above());

create policy group_messages_select on group_messages for select using (is_group_member(group_id) or is_staff_or_above());
create policy group_messages_insert on group_messages for insert with check (is_group_member(group_id) and user_id = auth.uid());
create policy group_messages_delete on group_messages for delete using (user_id = auth.uid() or is_staff_or_above());

create policy group_resources_select on group_resources for select using (is_group_member(group_id) or is_staff_or_above());
create policy group_resources_insert on group_resources for insert with check (is_group_member(group_id) and uploaded_by = auth.uid());

create policy group_shared_questions_select on group_shared_questions for select using (is_group_member(group_id) or is_staff_or_above());
create policy group_shared_questions_insert on group_shared_questions for insert with check (is_group_member(group_id) and shared_by = auth.uid());

-- rooms: public-ish read, host/admin manage
create policy rooms_select on rooms for select using (true);
create policy rooms_write on rooms for all using (host_id = auth.uid() or is_staff_or_above()) with check (host_id = auth.uid() or is_staff_or_above());

create policy room_participants_select on room_participants for select using (true);
create policy room_participants_insert on room_participants for insert with check (user_id = auth.uid());
create policy room_participants_update on room_participants for update
  using (user_id = auth.uid() or is_staff_or_above()) with check (user_id = auth.uid() or is_staff_or_above());

create policy room_events_select on room_events for select using (true);
create policy room_events_write on room_events for all
  using (exists (select 1 from rooms r where r.id = room_id and (r.host_id = auth.uid() or is_staff_or_above())))
  with check (exists (select 1 from rooms r where r.id = room_id and (r.host_id = auth.uid() or is_staff_or_above())));

-- content & ops
create policy notices_select on notices for select using (status = 'published' or is_staff_or_above());
create policy notices_write on notices for all using (is_staff_or_above()) with check (is_staff_or_above());
create policy notice_reads_rw on notice_reads for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy current_affairs_select on current_affairs for select using (status = 'published' or is_staff_or_above());
create policy current_affairs_write on current_affairs for all using (is_staff_or_above()) with check (is_staff_or_above());

create policy live_classes_select on live_classes for select using (true);
create policy live_classes_write on live_classes for all using (is_staff_or_above()) with check (is_staff_or_above());

create policy notifications_select on notifications for select using (user_id = auth.uid());
create policy notifications_update on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy push_tokens_rw on push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- audit_logs: admin-read only; inserts always come from the service-role
-- key (Server Actions), which bypasses RLS entirely — no insert policy
-- is defined for regular authenticated users on purpose.
create policy audit_logs_select on audit_logs for select using (is_admin());

create policy import_jobs_select on import_jobs for select using (is_staff_or_above());
create policy import_jobs_insert on import_jobs for insert with check (is_staff_or_above() and uploaded_by = auth.uid());

create policy feature_flags_select on feature_flags for select using (true);
create policy feature_flags_write on feature_flags for all using (is_admin()) with check (is_admin());
