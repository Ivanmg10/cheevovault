# CheevoVault

> One place for your achievements from **RetroAchievements**, **Steam** and
> **PlayStation** — library, stats, groups, public profiles and themes.

Live at [www.cheevovault.com](https://www.cheevovault.com) · pre-production at
[dev.cheevovault.com](https://dev.cheevovault.com) · version in
[`src/lib/version.ts`](src/lib/version.ts).

---

## What it does

- **Accounts** — open sign-up (username, password, required email) or with
  Steam (Steam sign-in, then a username and email; Steam linked at once) or with
  RetroAchievements (its username and Web API key; RA linked at once, name and picture filled in), password
  recovery and a soft email verification by mail, account deletion. Admin panel
  behind a second password check, with every action logged.
- **Welcome** — after signing up, `/welcome` walks a new account through what the
  app does, linking RetroAchievements (with a guide to finding the key), Steam and
  PlayStation, the profile, the style (with a live sample) and the privacy, one step
  at a time; every step can be skipped or gone back to.
- **Three platforms, linked by the user**
  - *RetroAchievements* — with the user's own Web API key (never a shared one).
  - *Steam* — by signing in on Steam (proves the account is yours; game details must be public).
  - *PlayStation* — by online ID, read through a pool of the app's own PSN accounts (added and renewed in the admin panel); PS3/Vita art from IGDB. Anyone sees the
    trophies, but **PSN counts in Vault Points only once the account is verified** (a code pasted in its About Me;
    one verified owner per account). Needs `migrations/046`.
- **Library** — recently played, playing, want to play, completed, all games;
  filters by console/platform, hidden games, pinned games.
- **Game pages** for each platform — an achievement table or mosaic, remembered in this browser,
  with search, filters, rarity, unearned missables on RA,
  progress, hashes (RA), subsets, and an "Ask an AI" export of the game's
  achievements (no account data in it).
- **Stats & activity** — heatmaps, streaks, best periods (in Vault Points, over your whole history),
  most achievements and most hours of the last 30 days, rarest unlocks,
  perfect/almost-there games, completion distribution.
- **Collection** (`/coleccion`, yours alone) — every game you took to 100 %: the latest in big,
  a year-by-month calendar, this year's pace, how the collection grew, the weekday you finish
  on, gaps and streaks, how long each took, and all of them by your order, year or month.
- **Groups** — named collections of games, public or private, shareable.
- **Social** — public profiles (opt-in), follow users, a following feed and
  user search, compare a game with someone else's progress. An achievement
  showcase (five earned achievements you choose) is what others see; your
  achievements to get stay yours. The Following page shows each person's last
  game, accounts, latest unlocks and showcase, and whether
  they are online or when they were last seen (each user can stop sharing it).
- **Rankings (beta)** — Vault Points, one score worth the same on every platform
  (rarity inside each game decides the value), with levels and tiers; rankings
  of everyone or of whom you follow, all time, this month or this week, public
  at `/rankings`. Each user can leave them from Preferences.
- **Public pages** — honest comparisons (vs Exophase, vs PSNProfiles) and
  how-tos at `/compare/*` and `/track/*`, plus a FAQ on the landing, for
  visitors and for what search engines and chat AIs read.
- **Personalization** — 22 themes (`THEMES` in `src/types/types.ts`), picked as a
  base and an option under it, with a favicon in the theme's colour, 9 UI
  languages (en, es, de, fr, it, ja, pl, pt, ru), taken from the browser until
  the user picks one, country with flag.

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack; auth gate in `src/proxy.ts`) |
| UI | React 19, Tailwind CSS v4, Framer Motion, Tabler Icons, Recharts |
| Auth | NextAuth.js v4 (credentials, JWT rebuilt from the DB) |
| Database | PostgreSQL on Neon, via a `pg` pool (`src/lib/db.js`) |
| Data | RetroAchievements API, Steam Web API, `psn-api`, IGDB |
| Email | Resend (REST, no SDK) |
| Hosting | Vercel, functions in `fra1`, daily crons (`vercel.json`) |
| Tests | Jest + Testing Library |

## Getting started

```bash
npm install              # also runs `prepare`, which enables .githooks
cp .env.example .env.local
npm run dev
```

**Every variable is explained in [`.env.example`](.env.example).** The minimum
to boot is `NEXTAUTH_URL`, `NEXTAUTH_SECRET` and `DATABASE_URL` (or `PREVIEW_DATABASE_URL`, a Neon branch for pre and local work, which wins outside production); each
integration switches itself off (and says so in the UI) when its keys are
missing:

| Without | What stops working |
|---|---|
| `STEAM_API_KEY` | Steam linking and data |
| `PSN_NPSSO` | Nothing once the PSN pool has an account (add them in the admin panel's PlayStation tab); with an empty pool, PSN linking answers `not-configured` |
| `PSN_SECRET_KEY` | The pool's NPSSOs and tokens are sealed from `NEXTAUTH_SECRET`, as before #178 |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | No Telegram alerts about the PSN pool; expiring sign-ins are mailed to the admins instead |
| `PSN_STATUS_TOKEN` | `GET /api/ops/psn/status` (the pool's state for the owner's agent) is a 404 |
| `PSN_MODE` | Nothing: `live`. `queue` reads only the core, `stale` never calls Sony (pages serve what is stored); the runbook in `docs/platforms/psn.md` says when |
| `WRAP_PREVIEW` | Nothing: off. `true` lets a signed-in player build their own annual wrap now, as a preview with their data up to today (the button on `/wrap/<year>`); the real ones are made on 24 December and replace it. Keep it off in production until December (`docs/wrap-plan.md`) |
| `PSN_POOL_ENABLED` | Nothing: the pool is on. `false` makes the oldest active PSN account do everything, no failover |
| `OPENXBL_API_KEY` | Xbox (admin-only for now) answers `not-configured` |
| `TWITCH_CLIENT_ID` / `_SECRET` | PS3/Vita games keep their trophy icon, no IGDB details |
| `RESEND_API_KEY` (+ `EMAIL_FROM`) | Password recovery and verification mail — see `docs/accounts.md` → Email |
| `CRON_SECRET` | The cron routes refuse to run |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `/privacy` has no contact address (required before going public) |
| `NEXT_PUBLIC_GA_ID` | No analytics and no cookie banner (that is fine) |

### PSN accounts, alerts and the status route

PSN is read through the app's own PlayStation accounts (never a user's, never a daily-use one), managed in the
admin panel's **PlayStation** tab: *Add account* or *Renew* walks through signing in by hand in a private window,
opening Sony's NPSSO page and pasting the value, which is tested before it is kept. Details: `docs/platforms/psn.md`
→ Service-account pool.

PSN pages read what a background sync stored in Postgres (`migrations/048`), never Sony: a just-linked profile shows its
skeleton for a minute or two, then the data. The sync runs after PSN traffic and from the daily `/api/cron/psn-worker`
(make it `* * * * *` on a Vercel Pro plan). No new variable. Details: `docs/platforms/psn.md` → Snapshots and sync queue.

- **Telegram** (optional): set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` to the owner's existing bot (the one
  Hermes uses) and chat, in every Vercel environment. Only production sends: production's pool tagged `[PRO]`, and
  pre's tagged `[PRE]` when `PREVIEW_DATABASE_URL` is also set in Production. The app only calls `sendMessage`.
- **Status for an agent**: set `PSN_STATUS_TOKEN`, then

  ```bash
  curl -s -H "Authorization: Bearer $PSN_STATUS_TOKEN" https://www.cheevovault.com/api/ops/psn/status
  curl -s -H "Authorization: Bearer $PSN_STATUS_TOKEN" https://dev.cheevovault.com/api/ops/psn/status   # pre
  ```

  Labels, states, days left, calls, 429s, canary and cooldowns only; 30 reads per 15 minutes per address.

### Run it with fake data

After `npm install`, run `npm run dev:mock` with Node 24. Open
[the login form](http://localhost:3100/authPage) and use **`mock-password-1`** for any account.
No environment file or platform account is needed. The launcher applies the base schema and
all migrations to an in-memory PGlite database, seeds it and starts Next.js. Ctrl+C discards
the session and all edits. Set `MOCK_PORT` (default 3100) or `MOCK_DB_PORT` (54329) to change ports.

| Username | What to try |
|---|---|
| `mock_nuevo` | [Sign in with the welcome return path](http://localhost:3100/authPage?next=/welcome) for a new account with nothing linked. A normal login returns home. |
| `mock_completo` | Admin with RA, Steam, verified PSN, Xbox and `/design`. Includes pins, groups, following, streak, collection and Vault Points. Build the preview at `/wrap/<current year>`. |
| `mock_vacio` | All three libraries linked and empty |
| `mock_fallos` | RA 500, Steam 503 and PSN awaiting its first sync |
| `mock_amigo` | Public RA and Steam profile in following and rankings |
| `spex_guy`, `ratman` | Public leaderboard profiles followed by `mock_completo` |
| `bluesoul`, `lunapixel`, `trophywolf`, `cartucho88`, `pumpernickel`, `akane_rx` | Other public leaderboard profiles with different Vault Points totals |

For `mock_completo`, the six latest games are Sly 2, Knights of the Old Republic II,
Pokémon Ruby, Crazy Taxi, Age of Empires II: Definitive Edition and Skate 3, in that order.
Sly 2 uses the real PS5 game definition and all 35 trophies from
[the PSN fixture](scripts/mock/fixtures/psn-sly2.json). The player's six unlocks,
playtime and dates are simulated.
The cover layout puts Sly 2 in the hero and starts the list below it with the next game.

The mock works without `scripts/mock/avatars/`. This folder is local only. Git ignores
everything in it except `.gitkeep`. To add a CheevoVault avatar, put `<username>.png`,
`<username>.jpg` or `<username>.webp` there and restart. The seed checks the image bytes
and accepts files up to 512 KiB. Missing or invalid files leave the avatar unset.

For `mock_completo`, you can also add `platform-ra.webp`, `platform-steam.webp`,
`platform-psn.webp` and `platform-xbox.webp` to that folder. Playwright's `routeArt`
serves each available image on the account page and the classic home profile cards.
These platform URLs are fictional, so the images won't load in a normal browser.

Both database URLs point to the local socket. Server fetches use fixtures for RA, Steam,
OpenXBL, IGDB and Twitch. PSN reads stored snapshots. Other external fetches, including
Sony, Resend and Telegram, are blocked. Google Fonts use local fallbacks.
In a normal browser the unoptimized images still load from public CDNs.
For offline Playwright audits install the routes **before** opening a page.

```js
import { routeArt } from './scripts/mock/playwright-art.mjs'

const context = await browser.newContext({ serviceWorkers: 'block' })
await routeArt(context)
const page = await context.newPage()
await page.goto('http://localhost:3100/authPage')
```

`routeArt` serves the cached images (the fixtures' art and the sign-in's art wall) and aborts other non-local requests, including the local Steam sign-in, which would redirect to Steam. Run
`node scripts/mock/generate.mjs` to rebuild the landing fixtures,
`node scripts/mock/generate-steam.mjs` to refresh the two additional Steam achievement lists from public pages and
`node scripts/mock/fetch-art.mjs` to refresh the art manually from public CDNs.

### Database

The `users` table predates [`migrations/`](migrations). A fresh database needs a base
schema first. [`scripts/mock/base-schema.sql`](scripts/mock/base-schema.sql) was rebuilt
from the application for the mock only. It is not production DDL. Once the appropriate
base schema exists, apply the migrations in order.

```bash
for f in migrations/*.sql; do psql "$DATABASE_URL" -f "$f"; done
```

> Pre (`develop` and local work) has its own database, a Neon branch of production,
> through `PREVIEW_DATABASE_URL`. Every migration is applied to both.

### Scripts

| Command | What |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run dev:mock` | Local dev server with fake accounts, platform fixtures and disposable PGlite |
| `npm test` | Jest |
| `npm run lint` | ESLint (`react-hooks/set-state-in-effect` is an error) |
| `npx tsc --noEmit` | Type check (CI runs it before lint) |
| `npm run build` | Production build |
| `node scripts/demo-rankings.mjs seed --follower=<you>` | Demo users with points and full Steam/PSN profiles, for trying the rankings and public profiles. **Preview database only** (refuses otherwise); `clear` removes them |
| `scripts/demo-personas.mjs` | The demo users that `demo-rankings.mjs` seeds, one by one (data only, not run on its own) |
| `scripts/measure-api-calls.js` | Run through Playwright `run-code`: the /api calls each main route makes on a full load, before and after a change (`docs/performance.md`) |

## Project layout

```
src/
  app/            routes (App Router) and API handlers (app/api/**/route.ts)
  components/     one folder per component, kebab-case/PascalCase.tsx
  context/        React contexts (library data per platform, theme, language…)
  hooks/          every custom hook (useXxx.ts)
  lib/            server code: auth, DB, RA/Steam/PSN/IGDB clients, caches, email
  utils/          pure transforms and helpers
  translations/   one file per language
  types/          shared types and constants
migrations/       numbered SQL migrations
docs/             internal docs — start at docs/README.md
```

A longer map with the data flow is in [`docs/architecture.md`](docs/architecture.md).

## Contributing

Short version — the full rules are in [`CLAUDE.md`](CLAUDE.md) → Git:

- Branch `<type>/<slug>` from `develop`, PR into `develop`, then `develop` → `main`.
- Conventional Commits in English (`feat(steam): …`), enforced by `.githooks/commit-msg`.
- The `pre-commit` hook bumps the patch version; minor/major is a manual `chore(release)`.
- `npm test`, `npm run lint` and `npm run build` pass before a PR.
- New user-facing strings go in every file under `src/translations/`.
- **Write down what you did** in [`docs/worklog.md`](docs/worklog.md), and
  update its area doc in `docs/` (and `CLAUDE.md`, if every task must obey it) when a rule or invariant changes.

## Credits

- **Country flags** are drawn by the "Twemoji Country Flags" font (`public/fonts/TwemojiCountryFlags.woff2`, from the `country-flag-emoji-polyfill` package, MIT), because Windows has no flag emoji. The flag artwork is [Twemoji](https://github.com/twitter/twemoji), © Twitter, Inc. and other contributors, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It only loads when a flag is on screen (`docs/performance.md`).

## Documentation

| File | For |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | The rules every task obeys, with a link to each area's doc in `docs/` (accounts, platforms, performance, social, releases…). |
| [`docs/README.md`](docs/README.md) | Index of internal docs |
| [`docs/architecture.md`](docs/architecture.md) | How the code is laid out and how data flows |
| [`docs/worklog.md`](docs/worklog.md) | What each session did, why, and what it left open |
| [`/privacy`](src/app/privacy), [`/terms`](src/app/terms) | Public policy; change them when data handling changes |
