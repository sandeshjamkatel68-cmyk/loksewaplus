-- Users who never set a name were shown as their email prefix (e.g.
-- "cricketdemon6"). Keep that, minus digits and separators, capitalised:
-- "cricketdemon6" -> "Cricketdemon". Only falls back to "Aspirant" when
-- nothing readable is left.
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
      nullif(initcap(btrim(regexp_replace(split_part(coalesce(email, ''), '@', 1), '[0-9०-९._+-]+', ' ', 'g'))), ''),
      'Aspirant'
    ) as display_name
  from profiles;
