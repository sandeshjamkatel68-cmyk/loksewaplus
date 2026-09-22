-- Typing test results + XP. Scoring happens entirely inside
-- submit_typing_result (SECURITY DEFINER), never trusting a WPM/accuracy
-- number the client computed — same reason submit_attempt (0016+) grades
-- server-side instead of accepting a score from the browser: a client can
-- always lie about its own arithmetic. The client sends the target
-- passage and what the user actually typed; the server re-derives
-- correctness, WPM and accuracy from those two strings itself.

create table typing_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  lang text not null check (lang in ('en', 'ne')),
  duration_seconds int not null check (duration_seconds in (60, 180, 300)),
  target_chars int not null,
  typed_chars int not null,
  correct_chars int not null,
  gross_wpm int not null,
  net_wpm int not null,
  accuracy numeric(5, 2) not null,
  xp_awarded int not null default 0,
  created_at timestamptz not null default now()
);
create index typing_results_user_id_created_at_idx on typing_results (user_id, created_at);

alter table typing_results enable row level security;

-- Read-only for the client; every write goes through the RPC below.
create policy typing_results_select on typing_results
  for select using (user_id = auth.uid());

-- 'typing_test' joins the existing set of XP sources rather than getting
-- its own ledger, so the dashboard's total XP and the leaderboard don't
-- need a second code path.
alter table xp_events drop constraint xp_events_source_check;
alter table xp_events add constraint xp_events_source_check
  check (source in ('attempt', 'streak', 'room_win', 'group_contribution', 'daily_bonus', 'typing_test'));

create or replace function submit_typing_result(
  p_lang text,
  p_duration_seconds int,
  p_target text,
  p_typed text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_chars int;
  v_typed_chars int;
  v_correct_chars int := 0;
  v_incorrect_chars int;
  v_minutes numeric;
  v_gross_wpm int;
  v_net_wpm int;
  v_accuracy numeric;
  v_xp int := 0;
  v_today_xp int;
  v_today_count int;
  i int;
begin
  if v_user_id is null then
    raise exception 'Not signed in';
  end if;
  if p_lang not in ('en', 'ne') then
    raise exception 'Invalid language';
  end if;
  if p_duration_seconds not in (60, 180, 300) then
    raise exception 'Invalid duration';
  end if;

  -- p_typed is never longer than p_target in the client UI (it stops
  -- accepting input at that length), but never trust that from outside.
  v_target_chars := length(p_target);
  v_typed_chars := least(length(p_typed), v_target_chars);
  v_minutes := p_duration_seconds / 60.0;

  for i in 1..v_typed_chars loop
    if substr(p_typed, i, 1) = substr(p_target, i, 1) then
      v_correct_chars := v_correct_chars + 1;
    end if;
  end loop;
  v_incorrect_chars := v_typed_chars - v_correct_chars;

  v_accuracy := case when v_typed_chars > 0 then round(100.0 * v_correct_chars / v_typed_chars, 2) else 0 end;
  v_gross_wpm := round(v_typed_chars / 5.0 / v_minutes);
  v_net_wpm := greatest(0, round(v_correct_chars / 5.0 / v_minutes - v_incorrect_chars / v_minutes));

  -- XP eligibility: enough was actually typed, accuracy wasn't a
  -- throwaway run, and the speed is inside plausible human range (a
  -- pasted answer would spike gross WPM far past this).
  if v_typed_chars >= 20 and v_accuracy >= 80 and v_gross_wpm <= 200 then
    select count(*), coalesce(sum(points), 0)
      into v_today_count, v_today_xp
      from public.xp_events
      where user_id = v_user_id and source = 'typing_test' and created_at >= date_trunc('day', now());

    if v_today_count < 10 then
      v_xp := least(round(v_net_wpm / 4.0)::int, 15);
      v_xp := greatest(0, least(v_xp, 1000 - (
        select coalesce(sum(points), 0) from public.xp_events
        where user_id = v_user_id and created_at >= date_trunc('day', now())
      )));
    end if;
  end if;

  insert into public.typing_results (
    user_id, lang, duration_seconds, target_chars, typed_chars, correct_chars,
    gross_wpm, net_wpm, accuracy, xp_awarded
  ) values (
    v_user_id, p_lang, p_duration_seconds, v_target_chars, v_typed_chars, v_correct_chars,
    v_gross_wpm, v_net_wpm, v_accuracy, v_xp
  );

  if v_xp > 0 then
    insert into public.xp_events (user_id, source, points) values (v_user_id, 'typing_test', v_xp);
    update public.profiles set xp = xp + v_xp where id = v_user_id;
  end if;

  return jsonb_build_object(
    'grossWpm', v_gross_wpm,
    'netWpm', v_net_wpm,
    'accuracy', v_accuracy,
    'correctChars', v_correct_chars,
    'incorrectChars', v_incorrect_chars,
    'xpAwarded', v_xp
  );
end;
$$;

grant execute on function submit_typing_result(text, int, text, text) to authenticated;

-- Personal best per language, for the results page and a small stats row.
-- security_invoker so this runs as the caller, not the view owner — it
-- relies on typing_results' own RLS (user_id = auth.uid()) to keep each
-- person's query limited to their own rows, same pattern as 0012/0013.
create or replace view typing_best
with (security_invoker = true) as
select distinct on (user_id, lang)
  user_id, lang, net_wpm, accuracy, created_at
from typing_results
order by user_id, lang, net_wpm desc, created_at desc;

grant select on typing_best to authenticated;
