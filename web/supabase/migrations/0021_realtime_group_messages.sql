-- Postgres Changes (Supabase Realtime) only delivers events for tables
-- explicitly added to this publication. RLS on group_messages already
-- correctly scopes delivery to actual members via is_group_member().
alter publication supabase_realtime add table group_messages;
