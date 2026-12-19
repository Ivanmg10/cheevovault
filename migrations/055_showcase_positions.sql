-- #242: the showcase has five fixed places (0..4) and may have gaps. Rows written before were 0- or 1-based lists:
-- renumber each user's from 0, in their order. Run once, before the code that reads positions as places.
UPDATE showcase_achievements s SET position = r.rn - 1
FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY position, created_at) AS rn FROM showcase_achievements) r
WHERE s.id = r.id;
