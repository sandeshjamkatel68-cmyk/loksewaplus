-- Grades a single room question server-side, same discipline as
-- submit_attempt: the client never learns is_correct until this
-- function says so (and only after the host has locked answers, per
-- the UI flow — this function itself doesn't enforce lock timing since
-- that's a pacing concern, not a security one; is_correct still never
-- leaks through any other path).
create or replace function submit_room_answer(
  p_room_id uuid,
  p_question_id uuid,
  p_selected_option_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.rooms%rowtype;
  v_attempt_id uuid;
  v_marks numeric;
  v_negative_marks numeric;
  v_correct_option_ids uuid[];
  v_is_correct boolean;
  v_points numeric := 0;
  v_already_answered boolean;
begin
  select * into v_room from public.rooms where id = p_room_id;
  if v_room.id is null then
    raise exception 'Room not found';
  end if;
  if v_room.status <> 'live' then
    raise exception 'Room is not live';
  end if;

  select id into v_attempt_id from public.attempts
    where room_id = p_room_id and user_id = auth.uid()
    limit 1;

  if v_attempt_id is null then
    insert into public.attempts (user_id, set_id, room_id, status)
    values (auth.uid(), v_room.set_id, p_room_id, 'in_progress')
    returning id into v_attempt_id;
  end if;

  select exists(
    select 1 from public.attempt_answers
    where attempt_id = v_attempt_id and question_id = p_question_id and is_correct is not null
  ) into v_already_answered;

  select marks, negative_marks into v_marks, v_negative_marks
  from public.questions where id = p_question_id;

  select array_agg(id order by label) into v_correct_option_ids
    from public.question_options where question_id = p_question_id and is_correct;

  v_is_correct :=
    array_length(p_selected_option_ids, 1) is not null
    and p_selected_option_ids @> coalesce(v_correct_option_ids, array[]::uuid[])
    and coalesce(v_correct_option_ids, array[]::uuid[]) @> p_selected_option_ids;

  v_points := case when v_is_correct then v_marks else -v_negative_marks end;

  insert into public.attempt_answers (attempt_id, question_id, selected_option_ids, is_correct, marks_awarded)
  values (v_attempt_id, p_question_id, p_selected_option_ids, v_is_correct, v_points)
  on conflict (attempt_id, question_id) do update
    set selected_option_ids = excluded.selected_option_ids,
        is_correct = excluded.is_correct,
        marks_awarded = excluded.marks_awarded
    where public.attempt_answers.is_correct is null;

  if not v_already_answered then
    insert into public.room_participants (room_id, user_id, score)
    values (p_room_id, auth.uid(), greatest(v_points, 0))
    on conflict (room_id, user_id) do update
      set score = public.room_participants.score + greatest(v_points, 0);
  end if;

  return jsonb_build_object(
    'is_correct', v_is_correct,
    'correct_option_ids', to_jsonb(coalesce(v_correct_option_ids, array[]::uuid[])),
    'points', v_points
  );
end;
$$;

grant execute on function submit_room_answer(uuid, uuid, uuid[]) to authenticated;
