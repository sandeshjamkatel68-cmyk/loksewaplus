-- Every room state transition (start, show question, lock & reveal,
-- advance, end) has only ever happened because an admin's own browser
-- called it - useStartRoom/useShowQuestion/useLockAndReveal/useEndRoom
-- in src/lib/queries/rooms.ts are plain client-side table writes, with
-- no server-side equivalent. A room scheduled for a time nobody is
-- actually around to host needs that same sequence to run on its own.
--
-- autopilot_tick() reimplements that exact sequence (same event types,
-- same payload shapes, same scoring/distribution queries) as one
-- security definer function, driven by pg_cron instead of a host's
-- clicks - it's additive and opt-in per room (rooms.autopilot), so an
-- admin-hosted room is completely unaffected.

alter table rooms add column if not exists autopilot boolean not null default false;

-- How long the reveal/explanation stays up before auto-advancing to
-- the next question - a fixed pause gives candidates a moment to read
-- the correct answer, same way a host pauses to narrate before
-- clicking Next in a manually-run room.
alter table rooms add column if not exists autopilot_reveal_pause_seconds int not null default 8;

create or replace function autopilot_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room record;
  v_question_ids uuid[];
  v_total int;
  v_latest public.room_events%rowtype;
  v_current_index int;
  v_next_question_id uuid;
  v_ends_at timestamptz;
  v_correct_option_ids uuid[];
  v_options record;
  v_distribution jsonb;
  v_option_label text;
  v_count int;
begin
  -- Phase 1: a scheduled, autopilot room whose time has come goes live.
  for v_room in
    select * from public.rooms
    where status = 'scheduled' and autopilot and scheduled_at is not null and scheduled_at <= now()
  loop
    update public.rooms set status = 'live', started_at = now() where id = v_room.id;
  end loop;

  -- Phase 2: every live autopilot room advances itself.
  for v_room in
    select * from public.rooms where status = 'live' and autopilot
  loop
    select array_agg(sq.question_id order by sq.sort_order)
      into v_question_ids
      from public.set_questions sq
      join public.questions q on q.id = sq.question_id
      where sq.set_id = v_room.set_id and q.status = 'published';
    v_total := coalesce(array_length(v_question_ids, 1), 0);
    if v_total = 0 then
      -- Nothing to play - end it rather than spin forever.
      insert into public.room_events (room_id, type, payload) values (v_room.id, 'ended', '{}'::jsonb);
      update public.rooms set status = 'ended', ended_at = now() where id = v_room.id;
      continue;
    end if;

    select * into v_latest from public.room_events
      where room_id = v_room.id order by created_at desc limit 1;

    if v_latest.id is null then
      -- Never shown a question yet - kick off question 1.
      insert into public.room_events (room_id, type, payload)
      values (v_room.id, 'question_shown', jsonb_build_object(
        'question_id', v_question_ids[1],
        'question_index', 0,
        'total_questions', v_total,
        'ends_at', (now() + make_interval(secs => v_room.question_duration_seconds))
      ));

    elsif v_latest.type = 'question_shown' then
      v_ends_at := (v_latest.payload->>'ends_at')::timestamptz;
      if v_ends_at is not null and now() > v_ends_at then
        -- Lock & reveal, same computation useLockAndReveal does client-side.
        select array_agg(id order by label) into v_correct_option_ids
          from public.question_options
          where question_id = (v_latest.payload->>'question_id')::uuid and is_correct;

        v_distribution := '{}'::jsonb;
        for v_options in
          select label from public.question_options
            where question_id = (v_latest.payload->>'question_id')::uuid
            order by label
        loop
          select count(*) into v_count
            from public.attempt_answers aa
            join public.attempts a on a.id = aa.attempt_id
            join public.question_options qo on qo.question_id = aa.question_id and qo.label = v_options.label
            where aa.question_id = (v_latest.payload->>'question_id')::uuid
              and a.room_id = v_room.id
              and qo.id = any(aa.selected_option_ids);
          v_distribution := v_distribution || jsonb_build_object(v_options.label, v_count);
        end loop;

        insert into public.room_events (room_id, type, payload)
        values (v_room.id, 'answers_locked', jsonb_build_object(
          'question_id', v_latest.payload->>'question_id',
          'correct_option_ids', to_jsonb(coalesce(v_correct_option_ids, array[]::uuid[])),
          'distribution', v_distribution
        ));
      end if;

    elsif v_latest.type = 'answers_locked' then
      if now() > v_latest.created_at + make_interval(secs => v_room.autopilot_reveal_pause_seconds) then
        -- Figure out which question that was, then move to the next one.
        select i - 1 into v_current_index
          from unnest(v_question_ids) with ordinality as t(qid, i)
          where t.qid = (v_latest.payload->>'question_id')::uuid;

        if v_current_index is not null and v_current_index + 1 < v_total then
          v_next_question_id := v_question_ids[v_current_index + 2]; -- 1-based array
          insert into public.room_events (room_id, type, payload)
          values (v_room.id, 'question_shown', jsonb_build_object(
            'question_id', v_next_question_id,
            'question_index', v_current_index + 1,
            'total_questions', v_total,
            'ends_at', (now() + make_interval(secs => v_room.question_duration_seconds))
          ));
        else
          -- Last question's reveal pause just elapsed - end the room,
          -- same final-rank computation useEndRoom does client-side.
          update public.room_participants rp
            set rank = ranked.rnk, finished_at = now()
            from (
              select user_id, row_number() over (order by score desc) as rnk
              from public.room_participants where room_id = v_room.id
            ) ranked
            where rp.room_id = v_room.id and rp.user_id = ranked.user_id;

          insert into public.room_events (room_id, type, payload) values (v_room.id, 'ended', '{}'::jsonb);
          update public.rooms set status = 'ended', ended_at = now() where id = v_room.id;
        end if;
      end if;
    end if;
  end loop;
end;
$$;

-- pg_cron's minimum granularity for a plain cron expression is one
-- minute, too coarse for a 60-second-per-question room (a reveal could
-- lag up to a minute behind its real deadline) - its interval-literal
-- schedule form runs sub-minute. submit_room_answer already enforces
-- the real deadline server-side regardless of when this tick gets to
-- it, so a few seconds of scheduling jitter only delays the *reveal*
-- UI, never actually extends anyone's answer window.
create extension if not exists pg_cron;

select cron.unschedule('autopilot-tick') where exists (
  select 1 from cron.job where jobname = 'autopilot-tick'
);
select cron.schedule('autopilot-tick', '15 seconds', 'select autopilot_tick()');
