-- Reading-comprehension typing practice: type the same passage a real
-- MCQ comprehension question set already uses, then answer that set's
-- real MCQs. Reuses the existing question bank for the MCQ phase (via
-- mcq_set_id -> question_sets, graded entirely by the existing
-- submit_attempt/get_attempt_review machinery - nothing new there) and
-- the existing typing_slab_marks formula (0063) for the typing phase,
-- so this is a thin pairing layer, not a second scoring engine.

create table typing_passage_sets (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ne text not null,
  passage_en text not null,
  passage_ne text,
  lang text not null default 'en' check (lang in ('en', 'ne')),
  duration_seconds int not null default 300,
  mcq_set_id uuid not null references question_sets (id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table typing_passage_sets enable row level security;

create policy typing_passage_sets_select on typing_passage_sets
  for select using (status = 'published' or public.is_staff_or_above());

create policy typing_passage_sets_staff_write on typing_passage_sets
  for all using (public.is_staff_or_above()) with check (public.is_staff_or_above());

create table comprehension_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  passage_set_id uuid not null references typing_passage_sets (id) on delete cascade,
  gross_wpm int not null,
  net_wpm int not null,
  accuracy numeric(5, 2) not null,
  typing_marks numeric(3, 2) not null,
  mcq_attempt_id uuid references attempts (id) on delete set null,
  status text not null default 'typed' check (status in ('typed', 'completed')),
  created_at timestamptz not null default now()
);
create index comprehension_attempts_user_id_idx on comprehension_attempts (user_id, created_at);

alter table comprehension_attempts enable row level security;

create policy comprehension_attempts_select on comprehension_attempts
  for select using (user_id = auth.uid());

-- All writes go through the RPCs below (security definer); the table
-- itself takes no direct insert/update from clients.

create or replace function submit_comprehension_typing(
  p_passage_set_id uuid,
  p_typed text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_set record;
  v_target text;
  v_target_chars int;
  v_typed_chars int;
  v_correct_chars int := 0;
  v_incorrect_chars int;
  v_minutes numeric;
  v_gross_wpm int;
  v_net_wpm int;
  v_accuracy numeric;
  v_target_words text[];
  v_typed_words text[];
  v_word_count int;
  v_correct_words int := 0;
  v_correct_wpm numeric;
  v_marks numeric(3, 2);
  v_attempt_id uuid;
  i int;
begin
  if v_user_id is null then
    raise exception 'Not signed in';
  end if;

  select * into v_set from public.typing_passage_sets where id = p_passage_set_id and status = 'published';
  if not found then
    raise exception 'Passage set not found';
  end if;

  v_target := case when v_set.lang = 'ne' then coalesce(v_set.passage_ne, v_set.passage_en) else v_set.passage_en end;
  v_target_chars := length(v_target);
  v_typed_chars := least(length(p_typed), v_target_chars);
  v_minutes := v_set.duration_seconds / 60.0;

  for i in 1..v_typed_chars loop
    if substr(p_typed, i, 1) = substr(v_target, i, 1) then
      v_correct_chars := v_correct_chars + 1;
    end if;
  end loop;
  v_incorrect_chars := v_typed_chars - v_correct_chars;

  v_accuracy := case when v_typed_chars > 0 then round(100.0 * v_correct_chars / v_typed_chars, 2) else 0 end;
  v_gross_wpm := round(v_typed_chars / 5.0 / v_minutes);
  v_net_wpm := greatest(0, round(v_correct_chars / 5.0 / v_minutes - v_incorrect_chars / v_minutes));

  v_target_words := regexp_split_to_array(trim(both from v_target), '\s+');
  v_typed_words := regexp_split_to_array(trim(both from p_typed), '\s+');
  v_word_count := least(coalesce(array_length(v_typed_words, 1), 0), coalesce(array_length(v_target_words, 1), 0));
  for i in 1..v_word_count loop
    if v_typed_words[i] = v_target_words[i] then
      v_correct_words := v_correct_words + 1;
    end if;
  end loop;

  v_correct_wpm := v_correct_words / v_minutes;
  v_marks := public.typing_slab_marks(v_set.lang, v_correct_wpm);

  insert into public.comprehension_attempts (user_id, passage_set_id, gross_wpm, net_wpm, accuracy, typing_marks)
  values (v_user_id, p_passage_set_id, v_gross_wpm, v_net_wpm, v_accuracy, v_marks)
  returning id into v_attempt_id;

  return jsonb_build_object(
    'comprehensionAttemptId', v_attempt_id,
    'grossWpm', v_gross_wpm,
    'netWpm', v_net_wpm,
    'accuracy', v_accuracy,
    'typingMarks', v_marks,
    'mcqSetId', v_set.mcq_set_id
  );
end;
$$;

revoke all on function submit_comprehension_typing(uuid, text) from public, anon;
grant execute on function submit_comprehension_typing(uuid, text) to authenticated;

-- Stitches the real MCQ attempt (created/submitted through the normal
-- attempt flow against passage_set.mcq_set_id) onto its comprehension
-- typing run, once both halves are done. Ownership of both rows is
-- checked server-side rather than trusted from the client.
create or replace function link_comprehension_mcq_attempt(
  p_comprehension_attempt_id uuid,
  p_mcq_attempt_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Not signed in';
  end if;

  if not exists (
    select 1 from public.attempts where id = p_mcq_attempt_id and user_id = v_user_id
  ) then
    raise exception 'Attempt not found';
  end if;

  update public.comprehension_attempts
  set mcq_attempt_id = p_mcq_attempt_id, status = 'completed'
  where id = p_comprehension_attempt_id and user_id = v_user_id;

  if not found then
    raise exception 'Comprehension attempt not found';
  end if;
end;
$$;

revoke all on function link_comprehension_mcq_attempt(uuid, uuid) from public, anon;
grant execute on function link_comprehension_mcq_attempt(uuid, uuid) to authenticated;
