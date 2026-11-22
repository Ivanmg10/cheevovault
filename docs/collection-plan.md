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

1. **Hero:** the latest 100 %, its picture fading into the text column through a soft mask, in both designs and themes.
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
- **Hours (chart 1):** Steam `playtime_forever`, PSN `playtimeMinutes`, RA `useRaPlaytime` (#227). A game with no hours is
  left out of the chart and the count says so ("de 28 con horas").
- **Rarity (chart 2), every platform (migrations/053):** `score_games.rarest` holds the lowest rarity among the achievements the player earned in that game, written by the score refresh from the inputs that score it (RA's `NumAwarded / players`, Steam's global %, PSN's trophy rarity, Xbox's). NULL = not read since 053 (such a game counts as pending once, like the RA hours backfill, so the next pass fills it); **-1 = read and no rarity known** (Xbox 360, private Steam stats), so a game with none is not read again for that alone. `GET /api/collection/facts` (DB only, `lib/collectionFacts.ts`) answers per finished game: a PlayStation game's platinum rarity from `psn_trophies` when it has one, otherwise `rarest` (values above 0 only). The card says "of N of your M games"; a game with no rarity data is left out of N.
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
