-- The public landing page showed hardcoded fake numbers ("12,480+
-- Questions", "24,592 Aspirants") that don't reflect the real, much
-- smaller amount of content actually in the database yet. profiles
-- and questions aren't safely countable directly by anon (profiles
-- has no anon-readable policy at all, and counting the full questions
-- table would include drafts). This RPC returns only the three
-- genuinely public, non-sensitive counts the landing page needs.
create or replace function get_public_stats()
returns table (total_questions bigint, total_users bigint, total_categories bigint)
language sql
security definer
set search_path = ''
stable
as $$
  select
    (select count(*) from public.questions where status = 'published'),
    (select count(*) from public.profiles),
    (select count(*) from public.categories where is_active);
$$;

grant execute on function get_public_stats() to anon, authenticated;
