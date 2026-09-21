-- Daily study reminder: an in-app notification (the existing
-- notifications table + bell — no push/email infrastructure needed)
-- sent once a day to users who opted in and haven't completed a set
-- yet today, Nepal time.

alter table profiles add column if not exists daily_reminder_enabled boolean not null default true;

create extension if not exists pg_cron with schema extensions;

create or replace function send_daily_study_reminders()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_npt_midnight timestamptz := date_trunc('day', now() at time zone 'Asia/Kathmandu') at time zone 'Asia/Kathmandu';
begin
  insert into public.notifications (user_id, type, title, body)
  select
    p.id,
    'daily_reminder',
    'Time for a quick practice session',
    'You have not practiced today — even one set keeps your streak alive.'
  from public.profiles p
  where p.daily_reminder_enabled
    and p.status = 'active'
    and not exists (
      select 1 from public.attempts a
      where a.user_id = p.id
        and a.status in ('submitted', 'evaluated')
        and a.submitted_at >= v_npt_midnight
    )
    and not exists (
      select 1 from public.notifications n
      where n.user_id = p.id
        and n.type = 'daily_reminder'
        and n.created_at >= v_npt_midnight
    );
end;
$$;

revoke all on function send_daily_study_reminders() from public, anon, authenticated;
grant execute on function send_daily_study_reminders() to service_role;

-- 19:00 Nepal time (13:15 UTC) — evening, after a typical work/school
-- day, while there's still time left to practice before bed.
select cron.schedule('daily-study-reminders', '15 13 * * *', $$select public.send_daily_study_reminders()$$);
