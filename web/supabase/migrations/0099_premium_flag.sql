-- No payment/merchant integration exists yet, but "premium" access is
-- already a label on sets/live classes/study materials with nothing
-- actually enforcing it - any signed-in student can already play a
-- premium set or read a premium study material in full. This adds the
-- one flag real gating needs (everyone starts false, i.e. not premium,
-- until a real checkout flow - or an admin by hand - flips it later).
alter table profiles add column if not exists is_premium boolean not null default false;
