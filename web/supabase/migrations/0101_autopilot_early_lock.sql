-- An autopilot question always waited out its full configured
-- duration even once every joined participant had already answered -
-- fine for a packed contest, pointless busywork for testing solo (or
-- with a small group that finishes early). Locks early once everyone
-- who's joined has submitted an answer for the current question, but
-- only after a short grace window (5s) past the last submission - not
-- the instant the last person answers - so a quick double-tap or a
-- near-simultaneous second answer isn't racing the lock.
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
  v_count int;
  v_participant_count int;
  v_answered_count int;
  v_last_answer_at timestamptz;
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

      select count(*) into v_participant_count
        from public.room_participants where room_id = v_room.id;

      select count(distinct a.user_id), max(aa.created_at) into v_answered_count, v_last_answer_at
        from public.attempt_answers aa
        join public.attempts a on a.id = aa.attempt_id
        where aa.question_id = (v_latest.payload->>'question_id')::uuid and a.room_id = v_room.id;

      if (v_ends_at is not null and now() > v_ends_at)
        or (
          v_participant_count > 0
          and v_answered_count >= v_participant_count
          and v_last_answer_at is not null
          and now() > v_last_answer_at + interval '5 seconds'
        )
      then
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
