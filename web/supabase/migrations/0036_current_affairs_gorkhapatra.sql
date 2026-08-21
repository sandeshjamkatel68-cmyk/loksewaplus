-- Two asks: (1) news/notice-type current affairs entries need a real
-- image (a Gorkhapatra clipping/photo), not just a text link, and (2)
-- published current-affairs MCQ questions should always show up as a
-- real, browsable exam category/subject — not just as a dashboard
-- teaser card that disappears once you scroll past it.

alter table current_affairs add column if not exists image_url text;

-- Ensure a permanent "Current Affairs" taxonomy branch exists. Slugs
-- are unique/on-conflict-safe, so re-running this migration is a
-- no-op once seeded.
insert into categories (name_en, name_ne, slug, description_en, description_ne, sort_order, is_active)
values (
  'Current Affairs',
  'समसामयिक',
  'current-affairs',
  'Daily current affairs based on Gorkhapatra and other national sources, covering news relevant to Loksewa exams.',
  'लोकसेवा परीक्षाहरूसँग सम्बन्धित गोरखापत्र लगायत राष्ट्रिय स्रोतहरूमा आधारित दैनिक समसामयिक जानकारी।',
  0,
  true
)
on conflict (slug) do nothing;

insert into levels (category_id, name_en, name_ne, slug, sort_order)
select id, 'Daily', 'दैनिक', 'daily', 0 from categories where slug = 'current-affairs'
on conflict (category_id, slug) do nothing;

insert into subjects (level_id, name_en, name_ne, slug, sort_order)
select l.id, 'Gorkhapatra Current Affairs', 'गोरखापत्र समसामयिक', 'gorkhapatra', 0
from levels l join categories c on c.id = l.category_id
where c.slug = 'current-affairs' and l.slug = 'daily'
on conflict (level_id, slug) do nothing;

-- Keeps one shared, always-published "Daily Current Affairs" set in
-- sync with whatever current-affairs MCQ entries are published, so it
-- shows up automatically in /exams and the authed exam browser without
-- an admin ever touching Sets directly for this content.
create or replace function refresh_current_affairs_set()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category_id uuid;
  v_level_id uuid;
  v_subject_id uuid;
  v_set_id uuid;
  v_question_ids uuid[];
  v_total_marks numeric;
  v_question_count int;
begin
  select id into v_category_id from public.categories where slug = 'current-affairs';
  select id into v_level_id from public.levels where category_id = v_category_id and slug = 'daily';
  select id into v_subject_id from public.subjects where level_id = v_level_id and slug = 'gorkhapatra';

  if v_subject_id is null then
    return;
  end if;

  select id into v_set_id from public.question_sets where slug = 'daily-current-affairs';
  if v_set_id is null then
    insert into public.question_sets
      (title_en, title_ne, slug, category_id, level_id, subject_id, status, mode, access, duration_seconds, total_marks)
    values (
      'Daily Current Affairs (Gorkhapatra)', 'दैनिक समसामयिक (गोरखापत्र)', 'daily-current-affairs',
      v_category_id, v_level_id, v_subject_id, 'published', 'daily', 'free', 60, 0
    )
    returning id into v_set_id;
  end if;

  select array_agg(distinct ca.question_id) into v_question_ids
  from public.current_affairs ca
  join public.questions q on q.id = ca.question_id and q.status = 'published'
  where ca.content_type = 'mcq' and ca.status = 'published' and ca.question_id is not null;

  delete from public.set_questions sq
  where sq.set_id = v_set_id
    and (v_question_ids is null or not (sq.question_id = any(v_question_ids)));

  insert into public.set_questions (set_id, question_id, sort_order)
  select v_set_id, qid, row_number() over ()
  from unnest(coalesce(v_question_ids, array[]::uuid[])) as qid
  on conflict (set_id, question_id) do nothing;

  select coalesce(sum(q.marks), 0), count(*) into v_total_marks, v_question_count
  from public.set_questions sq join public.questions q on q.id = sq.question_id
  where sq.set_id = v_set_id;

  update public.question_sets
  set total_marks = v_total_marks, duration_seconds = greatest(v_question_count * 60, 60)
  where id = v_set_id;
end;
$$;

create or replace function trg_refresh_current_affairs_set()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.refresh_current_affairs_set();
  return null;
end;
$$;

drop trigger if exists current_affairs_sync_set on current_affairs;
create trigger current_affairs_sync_set
after insert or update or delete on current_affairs
for each statement execute function trg_refresh_current_affairs_set();

-- Backfill immediately so the set/subject exist even before the next
-- current_affairs write fires the trigger.
select refresh_current_affairs_set();
