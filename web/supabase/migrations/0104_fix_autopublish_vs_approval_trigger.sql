-- 0103's publish_set_after_room_ends() update to question_sets ran
-- straight into 0097/0098's enforce_set_publish_approval trigger,
-- which raises unless public.is_admin() - true for an admin manually
-- clicking "End room", but false for autopilot_tick() (runs off
-- pg_cron, no auth.uid() session at all) and for the verification
-- script run through the service-role key. Worse, since that raise
-- happens inside the same statement as the room's own status update,
-- it rolled back the *room* ending too, not just the set publish.
--
-- Fix: a transaction-local flag publish_set_after_room_ends() sets
-- right before its own update, which enforce_set_publish_approval
-- treats as an explicit, narrowly-scoped admin-equivalent - nothing
-- else in the app sets this flag, so every other publish path (CSV
-- import, the admin Sets page, etc.) still needs public.is_admin().
create or replace function enforce_set_publish_approval()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and old.status <> 'published'
     and not public.is_admin()
     and coalesce(current_setting('app.room_auto_publish', true), '') <> 'true'
  then
    raise exception 'Only an admin can publish a set. Submit it for review instead.';
  end if;
  return new;
end;
$$;

create or replace function publish_set_after_room_ends()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'ended' and old.status <> 'ended' then
    perform set_config('app.room_auto_publish', 'true', true);
    update public.question_sets set status = 'published', published_at = now()
      where id = new.set_id and status = 'draft';
    update public.questions set status = 'published'
      where status = 'draft' and id in (
        select question_id from public.set_questions where set_id = new.set_id
      );
  end if;
  return new;
end;
$$;
