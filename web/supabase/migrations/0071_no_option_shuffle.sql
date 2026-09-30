-- Option shuffling has been removed as a feature (app code no longer
-- reads shuffle_options at all -- see src/app/app/play/[setId]/page.tsx
-- and offline-player.tsx): some MCQ options reference other options by
-- position ("Both A and C", "All of the above"), so randomizing option
-- order could make an option nonsensical or silently change its meaning.
-- Question order shuffling (shuffle_questions) is unaffected and still
-- varies per attempt. The column is kept (harmless, avoids touching
-- every insert site) but defaults to false and every existing row is
-- normalized to false so nothing in the admin/DB implies it still does
-- anything.
alter table question_sets alter column shuffle_options set default false;
update question_sets set shuffle_options = false where shuffle_options = true;
