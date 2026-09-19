-- Null = no preference set (or explicitly chose "everything") — shows
-- every category, same as today's behavior for every existing user, no
-- backfill needed. A non-null array scopes the dashboard's quick-action
-- category tiles to just those categories.
alter table profiles add column preferred_category_ids uuid[];
