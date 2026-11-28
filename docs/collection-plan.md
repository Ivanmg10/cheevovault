# The collection page — build plan (#171)

Status (2026-11-22): **slice 1 and slice 2 built (the page and its seven charts, #171, `feat/171-collection`).** Design approved: **v4**, variant b "El ritmo", on the
[collection canvas](https://claude.ai/artifact/4S4wdVf6yhgWH8WpX4q8iF#page-v4) (boards `C4`, `C4-movil`, `C4Juegos`,
`C4Ideas`; every round in `docs/designs.md`). The owner's answers are on #171. Where slice 1 lives: `src/components/collection-page/`
(one folder per block), `src/app/(main)/coleccion/`, `src/utils/collectionStats.ts`, `GET /api/collection/firsts` (`docs/architecture.md`).
What slice 1 changed from the canvas is in `docs/worklog.md` (2026-11-22, the collection page).

## What it is

`/coleccion`: a page of its own for the player's games finished at 100 %. The home's Collection section stays and gets a
"Ver todo" that opens it, as groups do. **Private** (only the player; the public profile keeps its completed strip).
**Separate from groups** (no filter, no shelf).

What counts as finished is the one rule per platform already in `docs/library.md` and `src/utils/completionDates.ts` /
`src/utils/perfectGames.ts` (RA mastery or completion, PSN platinum or the whole base set, Steam and Xbox the current set at
100 %). Never a second definition. Hidden games and consoles never count; Xbox only for an admin.

## The page (v4 "El ritmo", top to bottom)

1. **Hero (2026-11-28, the owner's pick "A El muro" on the banner canvas):** the card rests on a wall of the covers of the player's own
   finished games (`CoverWall`, tilted tiles under the accent, scan lines and a shade of the card's colour; the art is `wallArt`, Steam's portrait or
   the platform's icon, in the player's order); the title, the figures (finished, hardcore, PlayStation, this year; `Figure look="display" compact`)
   and the latest game's link on the left. Nothing at 100 % yet: the accent wash and a line saying so.
2. **Numbers** (grows out of the home's `CollectionNumbers`):
   - a year × month calendar of the 100 %;
   - this year's pace and its projection;
   - "Cómo ha crecido": cumulative growth with milestones and a point per month; hover, tap and keyboard show the month,
     "+N en el mes / total" and up to 3 games with cover and day (the line is `AchievementsLinePlot`'s family: recharts only
     through the lazy chart);
   - the weekday, the longest gap, the month streak;
   - "Del primer logro al último": how long each 100 % took.
3. **Charts** (the owner's pick, 2026-11-22, from the `C4Ideas` board): 1 Las horas de cada 100 %, 2 Lo más difícil que has
   acabado, 3 A qué hora lo cierras, 4 Por consola, 5 Cada año, de dónde, 6 Tus meses del año, 8 Lo retro: la edad del juego.
   **Not** 7 (Los siguientes) nor the donut that replaced it.
4. **All games:** Mi orden / Por año / Por mes, each top to bottom with one heading per year or month; the chosen mode is a
   synced preference (`src/utils/syncedPreferences.ts`). "Mi orden" is the home's own order (`usePerfectGamesOrder`).

## Data

- **The finished games, their dates and order:** what the home's section already builds client-side (`buildPerfectGames`,
  `perfectDates`, `usePerfectGamesOrder` in `MainPageCollection.tsx`). The page reuses it; no new platform call.
- **"Del primer logro al último" — the first unlock per game:** `score_games.unlocks` already holds `[unix day, points]`
  pairs per scored game (migrations/040), so the first unlock day is the smallest non-zero day. A DB-only route
  (`GET /api/collection/firsts`, `requireSession`, the player's own rows, hidden games out) answers
  `{ [gameKey]: firstDayIso }`. No new storage.
- **Hours until the 100 % (chart 1, 2026-11-28):** the hours a game had **when it got to 100 %**, never the lifetime total (the
  platforms only give today's, so a total would count the hours played after the 100 % and before the app existed).
  `GET /api/collection/hours` (DB only, `lib/collectionHours.ts`, `requireSession`) answers the player's `playtime_days` rows
  as `{ 'steam:620': [[day, minutes], ...] }` (a game's first row is its baseline; kept since 2026-11-21 for Steam and PSN, 2026-11-22
  for RA): Steam and RA rows only of a finished, not hidden game (`score_games`), every PSN row (they are per played title,
  `CUSA…`, not per trophy set; the page reads those of each set's `playedAs` and adds them). The page decides with
  `hoursAtFinish` (`utils/collectionCharts.ts`): the latest row **on or before the completion day** is the game's hours then; a
  game with no row that early is **unknown**, and so is a PSN set with one played title not kept yet, an Xbox game and a total of 0.
  Never estimated, never a fallback to the lifetime total. Completion days are the player's own calendar days and rows are UTC
  days, compared as plain day strings: at most one day of difference at the edge. A row is dated by the day the app read the rise,
  so a game played for days without opening the app reads a little low (a lower bound). The chart shows only the known games, the
  big figure is their median, and the note says "we know the hours of N of your M games"; with none known the figure says "Unknown"
  and the card explains that every new 100 % will fill it (it keeps its box). The bound: the table's own cap of 20,000 rows per person
  and platform. The owner's account today: only games finished from 2026-11-21 (Steam, PSN) or 2026-11-22 (RA) on can show hours.
- **Difficulty (chart 2, 2026-11-28), every platform (migrations/053 and 054):** the order is **`score_games.hardness`**, the Vault
  Points' own measure so a PSN trophy %, a Steam global % and an RA share compare: `log10(1 / rRel)` of the **rarest earned
  achievement**, where `rRel` is its rarity relative to the game's most common achievement (any, not only earned), floored at
  0.1 %, with the guards `scoreGame` uses (under 5 achievements it is against 100 %; RA's few-players softening). It is computed in
  `scoreGame` from the same `rel` the points use (no second formula; no Vault Points number and not `RULES_VERSION` changed) and
  written by the score refresh beside `rarest`. NULL = not read since 054 (a finished game with it NULL rides the pending `rarest`
  already causes, `rarityPending`; unfinished games are filled by their next read); **-1 = read and no rarity** (migration 054 marks
  the games whose `rarest` is already -1). Readers use only values above 0. The row still shows the real share of players:
  `score_games.rarest`, or a PlayStation game's platinum rarity from `psn_trophies` (`rarest` since 053: the lowest rarity among the
  achievements the player earned, written by the same refresh). A game with a share but no hardness yet is not ranked; the card says
  "N of your M games have the data". `GET /api/collection/facts` answers `{ rarity, platinum, hardness }` per game. The bar is the
  hardness scaled to the hardest; the tooltip says how many times rarer (`10^hardness`) than the game's most common achievement.
- **Hour of the day (chart 3):** the time of each game's completion date, in the reader's zone (`dates.ts`).
- **Console (4), year by platform (5), months (6):** from the finished games' console and date.
- **Release year (8), `game_release` (migrations/053):** one row per game, the same for everyone, filled from reads that already happen: RA's `Released` in the score refresh, IGDB for PS3/Vita in the PSN enrichment, IGDB's date on an Xbox game's page, plus Steam's store `appdetails` (new, bounded: at most 10 games per pass, kept forever, an unknown asked again after 90 days). The facts route reads `game_release` first, then `game_group_items.release_year`. **PS4/PS5 games have no year** (nothing already read carries it); the card says "of N with a known year" and that is honest, not a bug.

## Rules that apply

The library and the slant grammar; data never leans; one date format; nine languages, gender-neutral, no em dash;
composed skeletons on the real boxes and a section lands whole; entrances by class; cards sharing a row are one height
with no blank inside; 390, 1440, 2560 and the handhelds (1280×800, ~800×450, 760×360); the route is lazy and private
(`requireSession`); the home's section gets its "Ver todo".

## Slices

1. **The page:** route, hero, numbers (calendar, pace, growth chart with its hover, weekday, gap, streak, first-to-last),
   all games with the three modes and the synced preference, "Ver todo" on the home, skeleton, entrance, the firsts route.
2. **The charts (built 2026-11-22, `collection-charts/`, data in `utils/collectionCharts.ts`):** the seven picked on `C4Ideas`, as one section, each a block from the library with its own data util
   (tested) and its "of N with data" line.
