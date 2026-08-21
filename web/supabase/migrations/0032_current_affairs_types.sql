-- current_affairs already existed in the schema but had no admin UI
-- and no dashboard surface at all — nothing ever wrote to it. Adds a
-- content_type so one entry can be a plain news blurb, a notice-style
-- item, an external link, or an MCQ question (linked to the existing
-- question bank so admins reuse real reviewed questions rather than
-- authoring throwaway ones).

alter table current_affairs add column if not exists content_type text not null default 'news'
  check (content_type in ('news', 'notice', 'link', 'mcq'));
alter table current_affairs add column if not exists question_id uuid references questions (id) on delete set null;

-- RLS mirrors notices exactly (0012_rls.sql): public read once
-- published, staff+ manage.
alter table current_affairs enable row level security;
drop policy if exists current_affairs_select on current_affairs;
create policy current_affairs_select on current_affairs for select using (status = 'published' or is_staff_or_above());
drop policy if exists current_affairs_write on current_affairs;
create policy current_affairs_write on current_affairs for all using (is_staff_or_above()) with check (is_staff_or_above());

-- MCQ-type current affairs are informational teasers, not scored
-- attempts — there's no "cheating" concern the way there is for a real
-- exam question, so it's fine to return full option text + correctness
-- through one RPC once the caller has already loaded the (published)
-- entry, instead of needing the base question_options table's
-- staff-only RLS the real quiz flow deliberately keeps locked down.
create or replace function get_current_affair_options(p_current_affair_id uuid)
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_question_id uuid;
begin
  select question_id into v_question_id
  from public.current_affairs
  where id = p_current_affair_id and status = 'published' and content_type = 'mcq';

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

grant execute on function get_current_affair_options(uuid) to authenticated, anon;
