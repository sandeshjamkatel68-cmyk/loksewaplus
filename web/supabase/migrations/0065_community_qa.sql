-- Community Q&A: students ask questions inside the app, anyone signed in
-- can answer, and staff answers are badged "Team". Replaces having to
-- leave the app for the Contact page for every query.

create table if not exists community_questions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 8 and 200),
  body text check (char_length(coalesce(body, '')) <= 5000),
  topic text not null default 'exam' check (topic in ('exam', 'question', 'syllabus', 'app', 'other')),
  status text not null default 'published' check (status in ('published', 'hidden')),
  author_is_staff boolean not null default false,
  answer_count integer not null default 0,
  official_answered boolean not null default false,
  accepted_answer_id uuid,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now()
);
create index if not exists community_questions_activity_idx on community_questions (status, last_activity_at desc);
create index if not exists community_questions_author_idx on community_questions (author_id, created_at desc);

create table if not exists community_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references community_questions (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 2 and 5000),
  is_official boolean not null default false,
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists community_answers_question_idx on community_answers (question_id, created_at);
create index if not exists community_answers_author_idx on community_answers (author_id, created_at desc);

alter table community_questions
  add constraint community_questions_accepted_fk
  foreign key (accepted_answer_id) references community_answers (id) on delete set null;

-- Server-owned fields and spam limits live in triggers so a tampered
-- client can't mark itself "official" or flood the board.
create or replace function community_question_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.author_id := auth.uid();
  new.status := 'published';
  new.answer_count := 0;
  new.official_answered := false;
  new.accepted_answer_id := null;
  new.author_is_staff := public.is_staff_or_above();
  new.created_at := now();
  new.last_activity_at := now();
  new.title := btrim(new.title);
  if not new.author_is_staff and (
    select count(*) from public.community_questions
    where author_id = new.author_id and created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'You can post up to 10 questions a day. Please try again tomorrow.';
  end if;
  return new;
end $$;

create trigger community_questions_before_insert
  before insert on community_questions
  for each row execute function community_question_before_insert();

create or replace function community_answer_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.author_id := auth.uid();
  new.status := 'published';
  new.is_official := public.is_staff_or_above();
  new.created_at := now();
  if not exists (select 1 from public.community_questions where id = new.question_id and status = 'published') then
    raise exception 'This question is not available.';
  end if;
  if not new.is_official and (
    select count(*) from public.community_answers
    where author_id = new.author_id and created_at > now() - interval '1 day'
  ) >= 40 then
    raise exception 'You have reached the daily answer limit. Please try again tomorrow.';
  end if;
  return new;
end $$;

create trigger community_answers_before_insert
  before insert on community_answers
  for each row execute function community_answer_before_insert();

-- Keeps the denormalised counters on the question in step with its answers.
create or replace function community_recount(p_question_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.community_questions q set
    answer_count = (select count(*) from public.community_answers a where a.question_id = q.id and a.status = 'published'),
    official_answered = exists (select 1 from public.community_answers a where a.question_id = q.id and a.status = 'published' and a.is_official)
  where q.id = p_question_id;
$$;

create or replace function community_answer_after_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  qid uuid := coalesce(new.question_id, old.question_id);
  q record;
begin
  perform public.community_recount(qid);
  if tg_op = 'INSERT' then
    update public.community_questions set last_activity_at = now() where id = qid;
    select id, author_id, title into q from public.community_questions where id = qid;
    if q.author_id <> new.author_id then
      insert into public.notifications (user_id, type, title, body, deep_link)
      values (
        q.author_id,
        'community_answer',
        case when new.is_official then 'The Loksewa Plus team answered your question' else 'Someone answered your question' end,
        left(q.title, 140),
        '/app/community/' || q.id
      );
    end if;
  end if;
  return null;
end $$;

create trigger community_answers_after_change
  after insert or update of status or delete on community_answers
  for each row execute function community_answer_after_change();

-- Only the asker (or staff) can mark the answer that solved it.
create or replace function accept_community_answer(p_question_id uuid, p_answer_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  q record;
begin
  select author_id, accepted_answer_id into q from public.community_questions where id = p_question_id;
  if not found then raise exception 'Question not found.'; end if;
  if q.author_id <> auth.uid() and not public.is_staff_or_above() then
    raise exception 'Only the person who asked can accept an answer.';
  end if;
  if p_answer_id is not null and not exists (
    select 1 from public.community_answers where id = p_answer_id and question_id = p_question_id and status = 'published'
  ) then
    raise exception 'Answer not found.';
  end if;
  update public.community_questions
    set accepted_answer_id = case when accepted_answer_id = p_answer_id then null else p_answer_id end
    where id = p_question_id;
end $$;

alter table community_questions enable row level security;
alter table community_answers enable row level security;

revoke all on community_questions, community_answers from anon;

create policy community_questions_select on community_questions for select to authenticated
  using (status = 'published' or author_id = auth.uid() or is_staff_or_above());
create policy community_questions_insert on community_questions for insert to authenticated
  with check (author_id = auth.uid());
create policy community_questions_update on community_questions for update to authenticated
  using (is_staff_or_above()) with check (is_staff_or_above());
create policy community_questions_delete on community_questions for delete to authenticated
  using (author_id = auth.uid() or is_staff_or_above());

create policy community_answers_select on community_answers for select to authenticated
  using (
    (status = 'published' or author_id = auth.uid() or is_staff_or_above())
    and exists (select 1 from community_questions q where q.id = question_id)
  );
create policy community_answers_insert on community_answers for insert to authenticated
  with check (author_id = auth.uid());
create policy community_answers_update on community_answers for update to authenticated
  using (is_staff_or_above()) with check (is_staff_or_above());
create policy community_answers_delete on community_answers for delete to authenticated
  using (author_id = auth.uid() or is_staff_or_above());

revoke execute on function accept_community_answer(uuid, uuid) from public, anon;
grant execute on function accept_community_answer(uuid, uuid) to authenticated;

revoke execute on function community_recount(uuid) from public, anon, authenticated;
