-- The Progress page's "Study Consistency" heatmap and "Longest streak"
-- badge were entirely fake: a pseudo-random heatLevel(seed) function
-- and a hardcoded "21 days" string, never touching real data — which
-- is why a brand-new account showed a 21-day streak on day one.
--
-- profiles.streak_days already tracks the CURRENT streak for real (see
-- 0017/bump_streak), but nothing tracks the longest one ever reached.
-- Adds that column and folds it into bump_streak.

alter table profiles add column if not exists longest_streak_days int not null default 0;
update profiles set longest_streak_days = streak_days where longest_streak_days < streak_days;

create or replace function bump_streak(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last_active date;
  v_new_streak int;
begin
  select last_active_date, streak_days into v_last_active, v_new_streak from public.profiles where id = p_user_id;

  v_new_streak := case
    when v_last_active = current_date then v_new_streak
    when v_last_active = current_date - 1 then v_new_streak + 1
    else 1
  end;

  update public.profiles
  set
    streak_days = v_new_streak,
    longest_streak_days = greatest(longest_streak_days, v_new_streak),
    last_active_date = current_date
  where id = p_user_id;
end;
$$;
