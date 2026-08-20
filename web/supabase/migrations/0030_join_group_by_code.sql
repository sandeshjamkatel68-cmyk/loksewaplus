-- "Join with a code" was silently broken for every group: new groups
-- default to visibility = 'private' (0009_social.sql), and
-- study_groups_select only allows reading a row you're already a
-- member of, staff, or a public group. A non-member trying to look up
-- a private group by its join code therefore always got zero rows
-- back from the client-side SELECT — not an error, just an empty
-- result — which the UI correctly reported as "No group found with
-- that code" even when the code was completely valid. Classic
-- chicken-and-egg: you can't see the group until you're a member, and
-- you can't become a member without first seeing it to join.
--
-- A SECURITY DEFINER RPC breaks the cycle: it looks the group up on
-- the caller's behalf (bypassing the membership-gated SELECT just for
-- this one lookup), then adds them as a member — all in one step, so
-- the client never needs read access to a group it isn't in yet.

create or replace function join_group_by_code(p_join_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group public.study_groups%rowtype;
  v_member_count int;
begin
  select * into v_group from public.study_groups
  where upper(join_code) = upper(trim(p_join_code)) and status = 'active';

  if v_group.id is null then
    raise exception 'No group found with that code';
  end if;

  if exists (select 1 from public.group_members where group_id = v_group.id and user_id = auth.uid()) then
    raise exception 'You are already in this group';
  end if;

  select count(*) into v_member_count from public.group_members where group_id = v_group.id;
  if v_member_count >= v_group.member_limit then
    raise exception 'This group is full';
  end if;

  insert into public.group_members (group_id, user_id, role) values (v_group.id, auth.uid(), 'member');

  return v_group.id;
end;
$$;

grant execute on function join_group_by_code(text) to authenticated;
