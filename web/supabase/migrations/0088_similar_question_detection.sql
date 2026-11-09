-- Nothing warned an admin when a new question looked like one already
-- in the bank -- easy to accidentally re-enter the same question from
-- the same source material, worded slightly differently. pg_trgm gives
-- fast fuzzy text similarity without building any ML/embeddings
-- pipeline for what's a fairly simple need.
create extension if not exists pg_trgm with schema extensions;

-- GIN trigram index so similarity search on question_en stays fast as
-- the bank grows, instead of a sequential scan over every question.
create index if not exists questions_question_en_trgm_idx
  on public.questions using gin (question_en extensions.gin_trgm_ops);

create or replace function find_similar_questions(p_text text, p_threshold real default 0.35, p_limit int default 5)
returns table (id uuid, question_en text, status text, similarity real)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff_or_above() then
    raise exception 'not allowed';
  end if;

  return query
    select q.id, q.question_en, q.status, extensions.similarity(q.question_en, p_text) as similarity
    from public.questions q
    where extensions.similarity(q.question_en, p_text) > p_threshold
    order by similarity desc
    limit p_limit;
end;
$$;

grant execute on function find_similar_questions(text, real, int) to authenticated;
