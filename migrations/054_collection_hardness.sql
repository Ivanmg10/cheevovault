-- How hard a game's hardest earned achievement is, for the collection page's "hardest you have finished" (#171):
-- log10(1 / rRel) of the rarest earned achievement, where rRel is its rarity relative to the game's most common
-- achievement (floored at 0.1 %, the same guards as the Vault Points' difficulty), so a PlayStation trophy %, a Steam
-- global % and an RA share are comparable. Written by the score refresh next to `rarest`, from the same inputs.
-- Additive: code that does not know the column ignores it. No Vault Points number changes (RULES_VERSION stays).
--
-- NULL = not computed yet: a finished game with none is read once more by the refresh, at the platform's pace, with
-- the pending that `rarest` already causes. -1 = computed and no rarity is known. Readers use only values above 0.
ALTER TABLE score_games ADD COLUMN IF NOT EXISTS hardness REAL;

-- A game already read with no rarity at all has none to compute either: marked now, so it is not read again for this.
UPDATE score_games SET hardness = -1 WHERE hardness IS NULL AND rarest = -1;
