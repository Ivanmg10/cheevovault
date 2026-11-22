-- The hours each person played per game and day, for Steam and PlayStation (#208), so the annual wrap and the
-- trajectory can say how long a game was played in a period. One row for each day a game's total went up, with the
-- total seen that day (the last read of the day wins); a game's first row is its starting point, never played time.
-- The day is the UTC day the app READ the rise, not the day it was played: the server has no stored time zone,
-- and comparisons between people use the UTC day. Hours played on a day nobody read land on the next read's day.
-- Written by src/lib/playtimeDays.ts from the reads already made (no new platform call), at most 20000 rows per
-- person and platform, gone with the user (cascade) and when the platform is unlinked. The code works without
-- this table: a failed write is logged and the read it rides on goes on.
CREATE TABLE IF NOT EXISTS playtime_days (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source   TEXT NOT NULL CHECK (source IN ('steam', 'psn')),
  game_key TEXT NOT NULL,
  day      DATE NOT NULL,
  minutes  INTEGER NOT NULL,
  PRIMARY KEY (user_id, source, game_key, day)
);
