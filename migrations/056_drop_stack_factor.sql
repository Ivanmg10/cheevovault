-- #241: every copy of a game counts whole; the stack factor is gone. Run on production only after the code that stops
-- reading it is live (pre: when merged into develop). Idempotent.
--
-- The weeks and months were stored with the factor in them, and only a refresh rebuilds a user's (inactive users are
-- not refreshed), so they are rebuilt here from the stored unlocks, as `rebuildPeriods` (src/lib/scoreRefresh.ts) does:
-- Monday-UTC weeks and UTC months, suspect and hidden games left out, rounded, only periods above zero.
BEGIN;

DELETE FROM score_periods;

INSERT INTO score_periods (user_id, source, kind, start, points)
SELECT user_id, source, kind, start, ROUND(SUM(p))::int
FROM (
  SELECT g.user_id, g.source, k.kind,
         date_trunc(CASE k.kind WHEN 'w' THEN 'week' ELSE 'month' END,
                    to_timestamp((x->>0)::double precision) AT TIME ZONE 'UTC')::date AS start,
         (x->>1)::numeric AS p
  FROM score_games g
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(g.unlocks) = 'array' THEN g.unlocks ELSE '[]' END) x
  CROSS JOIN (VALUES ('w'), ('m')) AS k(kind)
  WHERE g.flag IS DISTINCT FROM 'suspect'
    AND NOT EXISTS (SELECT 1 FROM hidden_games h WHERE h.user_id = g.user_id AND h.source = g.source AND h.game_id = g.game_id)
    AND COALESCE((x->>0)::numeric, 0) <> 0
    AND COALESCE((x->>1)::numeric, 0) <> 0
) s
GROUP BY user_id, source, kind, start
HAVING ROUND(SUM(p)) > 0;

ALTER TABLE score_games DROP COLUMN IF EXISTS stack_factor;

COMMIT;
