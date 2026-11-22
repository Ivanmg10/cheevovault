-- The annual wrap's snapshots (#172, docs/wrap-plan.md): one row per player and year, built ahead by a job
-- (src/lib/wrapJob.ts, run by /api/cron/wrap and the admin's "build now"), never on a read. `data` is the
-- snapshot (shape and version in src/types/wrap.ts): the year's unlocks compact, the games, the hours, the
-- 100 % games, the rarest, the Vault Points of the year and the comparisons with other players. It holds no
-- username, ids or keys and nothing from "achievements to get". `story_seen_at` is when the player saw the story
-- (later visits open the page); a snapshot already seen is never rebuilt. One row per player and year is its own
-- cap; gone with the user (cascade). /privacy says it. Additive and idempotent: nothing reads it before #172.
CREATE TABLE IF NOT EXISTS wrap_snapshots (
  user_id       INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year          SMALLINT    NOT NULL,
  data          JSONB       NOT NULL,
  built_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  story_seen_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, year)
);
