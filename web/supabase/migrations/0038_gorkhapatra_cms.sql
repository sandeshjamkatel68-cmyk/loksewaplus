-- A dedicated CMS, separate from the generic current_affairs feature:
-- Gorkhapatra (Nepal's state newspaper) publishes a weekly GK column
-- every Wednesday with three distinct parts admins want to replicate
-- exactly — an MCQ set, "Bastugat Prashna Uttar" (objective Q&A), and
-- "Bisayagat Samagri" (subject-wise material, same Q&A shape as
-- bastugat). Unlike the exam taxonomy, this section must always be
-- reachable in the app regardless of whether content exists yet — it's
-- a fixed nav destination, not something that appears/disappears with
-- content the way exam categories now do (0037).
create table if not exists gorkhapatra_entries (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('mcq', 'bastugat', 'bisayagat')),
  published_date date not null default current_date,
  -- mcq: reuses the real question bank + question_options, same as
  -- current_affairs' mcq teaser, so it's a real reviewed question with
  -- real options rather than a throwaway inline one.
  question_id uuid references questions (id) on delete set null,
  -- bastugat/bisayagat: a direct question+answer pair, no options —
  -- these aren't scored quizzes, they're reference Q&A replicating the
  -- newspaper column verbatim.
  question_en text not null default '',
  question_ne text not null default '',
  answer_en text not null default '',
  answer_ne text not null default '',
  image_url text,
  source_url text,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  sort_order int not null default 0,
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger gorkhapatra_entries_set_updated_at before update on gorkhapatra_entries
  for each row execute function set_updated_at();
create index if not exists gorkhapatra_entries_section_date_idx
  on gorkhapatra_entries (section, published_date desc);

alter table gorkhapatra_entries enable row level security;
create policy gorkhapatra_entries_select on gorkhapatra_entries for select
  using (status = 'published' or is_staff_or_above());
create policy gorkhapatra_entries_write on gorkhapatra_entries for all
  using (is_staff_or_above()) with check (is_staff_or_above());

-- Same reasoning as get_current_affair_options (0032): an mcq entry
-- here is an informational teaser once already loaded from a
-- published row, not a scored attempt, so it's fine to return full
-- option text + correctness through one RPC instead of going through
-- question_options' staff-only RLS.
create or replace function get_gorkhapatra_mcq_options(p_entry_id uuid)
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_question_id uuid;
begin
  select question_id into v_question_id
  from public.gorkhapatra_entries
  where id = p_entry_id and status = 'published' and section = 'mcq';

  if v_question_id is null then
    return;
  end if;

  return query
    select jsonb_build_object(
      'id', o.id, 'label', o.label, 'text_en', o.text_en, 'text_ne', o.text_ne, 'is_correct', o.is_correct
    )
    from public.question_options o
    where o.question_id = v_question_id
    order by o.label;
end;
$$;

grant execute on function get_gorkhapatra_mcq_options(uuid) to authenticated, anon;
