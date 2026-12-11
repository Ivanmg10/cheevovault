-- RetroAchievements joins Steam and PlayStation in `playtime_days` (#227): its API gives each game's total play
-- time (UserTotalPlaytime, in seconds; the app keeps minutes), read by the score refresh and the game page.
-- Only the allowed sources change. Postgres auto-named the check in 050 `playtime_days_source_check`; the drop
-- is IF EXISTS so the migration can run twice. Additive: no row changes, and the code works without it (a failed
-- write is logged and the read it rides on goes on).
ALTER TABLE playtime_days DROP CONSTRAINT IF EXISTS playtime_days_source_check;
ALTER TABLE playtime_days ADD CONSTRAINT playtime_days_source_check CHECK (source IN ('steam', 'psn', 'ra'));
