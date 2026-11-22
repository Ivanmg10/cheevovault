-- Facts for the collection page's charts (#171): how rare a game's hardest earned achievement is, and when each
-- game came out. Additive: a column and a table; code that does not know them ignores them.

-- The lowest rarity (share of players, 0-100) among the achievements the player has EARNED in that game, written
-- by the score refresh from the same inputs that score the game (RA's, Steam's global %, PSN's trophy rarity,
-- Xbox's). NULL = not computed yet (rows scored before this migration, and provisional ones): the refresh reads such
-- a game once more and fills it. -1 = computed and no rarity is known (Xbox 360, private Steam stats...), so it is
-- not read again for that alone. Readers use only values above 0.
ALTER TABLE score_games ADD COLUMN IF NOT EXISTS rarest REAL;

-- A game's release year, one row per game and the same for everyone (no user data), filled from reads that already
-- happen (RA's `Released` in the score refresh, IGDB art for PS3/Vita in the PSN enrichment) and, for Steam, a
-- bounded store lookup in the score pass. `year` NULL = checked and unknown: not asked again for 90 days.
CREATE TABLE IF NOT EXISTS game_release (
  source     TEXT        NOT NULL,
  game_id    BIGINT      NOT NULL,
  year       SMALLINT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (source, game_id)
);
