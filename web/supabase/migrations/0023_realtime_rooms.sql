-- Same reasoning as 0021 for group_messages: Postgres Changes only
-- delivers for tables explicitly added to this publication. RLS on
-- both tables already permits broad read (rooms/room_participants are
-- public-ish per 0012), so this just turns delivery on.
alter publication supabase_realtime add table room_events;
alter publication supabase_realtime add table room_participants;
