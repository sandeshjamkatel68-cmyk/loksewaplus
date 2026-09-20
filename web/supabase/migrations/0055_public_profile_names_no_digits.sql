-- Names shown to other users (rankings, groups, rooms) should never carry
-- digits, e.g. from someone typing "john123" as a name. Strip Latin and
-- Devanagari digits and collapse the leftover whitespace.
create or replace view public_profiles with (security_invoker = false) as
  select
    id,
    first_name,
    last_name,
    avatar_url,
    xp,
    streak_days,
    coalesce(
      nullif(btrim(regexp_replace(regexp_replace(concat_ws(' ', first_name, last_name), '[0-9०-९]+', '', 'g'), '\s+', ' ', 'g')), ''),
      'Aspirant'
    ) as display_name
  from profiles;
