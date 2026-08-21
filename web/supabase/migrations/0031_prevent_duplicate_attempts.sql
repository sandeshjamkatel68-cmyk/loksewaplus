-- Found while testing: useOrCreateAttempt (the "resume or start a new
-- attempt" hook) is a client-side read-then-write with no atomicity.
-- Every answer-save mutation invalidates the same query key it reads,
-- so a save still in flight when Submit fires can have its refetch
-- land *after* the attempt flips to 'evaluated' — at that instant the
-- refetch sees "no in_progress attempt for this set" and silently
-- creates a phantom new one. Reproduced live: submitting a real
-- attempt left two extra blank in_progress attempts behind for the
-- same set, corrupting the "Continue where you left off" dashboard
-- card into pointing at a 0/N attempt the user never started.
--
-- A unique partial index makes this impossible at the database level
-- regardless of how the race happens client-side: only one in_progress
-- attempt per (user, set) can ever exist. The client's insert is
-- updated to fall back to re-selecting the existing row on conflict
-- instead of erroring.

create unique index if not exists attempts_one_in_progress_per_user_set
  on attempts (user_id, set_id)
  where status = 'in_progress';
