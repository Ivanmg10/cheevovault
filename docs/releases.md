# Releases, environments and migrations

Moved out of `CLAUDE.md` on 2026-11-07 (#124). `CLAUDE.md` → Versioning keeps the scheme and the
auto-bump; → Git keeps the branch flow. This file has the history, the release gates, the
environments and the migrations that must be applied.

## Milestones

- `0.8.x` — login/register polish + optimizations
- `0.9.x` — stats page reorganization, Steam, email, analytics
- `1.0.0` — released 2026-10-02: Steam integration, every release gate below
  closed, privacy policy and account deletion
- `1.x.0` — new sections (see `roadmap.md`); `1.x.y` — fixes
- `1.3.0` — a loading state on every route (its own skeleton, and a thin line
  along the top while a page is on its way) and the functions in `fra1`, next
  to the database. Never reached `main` on its own; it shipped inside 1.4.0
- `1.4.0` — released to `main` 2026-10-14: public profiles rebuilt
  (hero with tabs, opt-in gender, open and compare a user's game), follows and
  the Following section, theme accents reworked, "Ask an AI" export, internal
  docs and the PR description check
- `1.5.0` — Xbox through OpenXBL, 1:1 with PSN but **admin-only** (`platforms/xbox.md`), a preference
  per platform to choose which consoles show, preferences that follow the account (`migrations/033`–`036`),
  account preferences in tabs, the library layout remembered, total play time, and a stricter reading of
  private profiles and refused keys on every platform. Built on `develop` in October 2026, with `037`
  (order of pinned achievements); it reached `main` inside 1.7.0.
- `1.6.0` — the Following restyle, presence, the showcase and the **rankings, a beta** (Vault Points,
  `social.md`), with `038`–`040`. Built on `feat/social-rankings` (split out of `improvements_11` on
  2026-10-20); it reached `main` inside 1.7.0.
- `1.7.0` — released to `main` 2026-11-02: the component library and the two designs, a skeleton
  and an entrance for every page, the welcome after sign-up, sign-up and linking through Steam and
  RetroAchievements, public profile cards, streaks in the rankings, Xbox quota hardening, the v1.7
  audit fixes. Migrations `041`–`044` are in production (`043`, `044` applied 2026-11-02, just before
  the release)
- `1.8.0` — prepared for `main` 2026-11-21: the antislop audit and its plan (CI on every PR, dead code out, shared
  helpers, the library filled and guarded, every dialog a lazy `Modal`, contrast tests for every theme, every text
  through `T`, one shell per platform family), identity B v2 (one slant, the mark) in both designs, every screen
  reworked from the canvas, the new landing, the theme picker by base, handheld sizes, Steam last-played for every
  account, and **PSN at scale** (epic #174: verification for Vault Points, the service-account pool with its admin
  panel and Telegram alerts, snapshots in Postgres with a sync queue, the sync on screen). Migrations `045`–`049`
  were in production before the release (2026-11-16 and 2026-11-19)
- `1.9.0` — prepared for `main` 2026-12-11: the annual wrap and RetroAchievements play time (#228), the collection
  page `/coleccion` (#229), the Activity tab redesigned and the admin's PSN warning (#235). Migrations `051`–`054`
  were in production before the release (2026-11-21 to 2026-11-28). `WRAP_PREVIEW` stays unset in production
- Since 1.8.0 every commit bumps the patch (`src/lib/version.ts`); the next minor is the owner's call.

## Release gates — what had to be true before 1.0 (all closed)

All of these have been closed since 1.0.0 (2026-10-02). **Warn the user,
unprompted, if one stops being true** (a variable removed from Vercel, the
domain unverified in Resend) while they talk about a release or 'going live'.
They asked for this reminder on purpose, because it is easy to forget.

- [x] **`cheevovault.com` verified in Resend, with `EMAIL_FROM` set on it**
      (2026-10-02). Password recovery reaches every user, not only the Resend
      account owner.
- [x] `NEXTAUTH_URL` set to `https://www.cheevovault.com` in Vercel. **www, not
      the apex**: the apex 308-redirects to www, so that is the host visitors
      are on. Reset links are built from it, and NextAuth compares it against
      the real host when signing in.
- [x] `migrations/018_unique_username_email.sql` run (2026-10-02). Two
      sign-ups racing each other can no longer take the same username or
      address, in any case.
- [x] `NEXT_PUBLIC_CONTACT_EMAIL` set in Vercel (2026-10-02). `/privacy`
      shows it, with the data controller from `src/lib/siteUrl.ts`, as the
      address for data requests; the GDPR wants both on a public site.
- [x] Email verification decided: shipped, soft. A banner on the account page
      for an unconfirmed address, with a resend button. Nothing is ever
      blocked — not sign-in, not a feature. See `accounts.md` → Email.
- [x] `migrations/011_drop_sourceless_game_keys.sql` run (2026-09-28). The
      sourceless unique keys are gone, so an RA game and a Steam app with the
      same number can both be pinned and both sit in one group. Code older
      than the Steam work can no longer pin against this database: its
      `ON CONFLICT (…, game_id)` has no constraint left to name.

## Migrations that must be applied first

`migrations/` holds `002`–`049`. **Every migration is applied twice**: to pre first, to production when
the work reaches `main` (see Environments). Any other database needs each one before the code that
reads it runs. What each breaks without it, as `CLAUDE.md` used to say section by section:

| Migration | What it is | Applied | Without it |
|---|---|---|---|
| `011_drop_sourceless_game_keys` | RA and Steam ids can share a number | 2026-09-28 | Code older than Steam can no longer pin (its `ON CONFLICT (…, game_id)` has no constraint) |
| `016_password_resets` | Password reset tokens | — | — |
| `017_email_verification` | `users.email_verified_at` | — | — |
| `018_unique_username_email` | Racing sign-ups cannot share a name or address | 2026-10-02 | — (a release gate) |
| `020_admin_actions` | The admin log | 2026-10-02 | — |
| `026` | `psn_credentials`, the NPSSO encrypted | — | — |
| `028` | Drops the "Steam already linked elsewhere" check | — | — |
| `033`–`035` | Xbox columns, `'xbox'` source, pinned achievements | 2026-10-15 | — |
| `036_user_preferences` | `users.preferences` | — | — |
| `037_pinned_achievements_position` | Order of pinned achievements | 2026-10-17 | Every pins read answers 500 |
| `038_user_presence` | `last_seen_at`, `show_presence` | 2026-10-19 | **Every signed-in request fails** (`userRecord` reads `show_presence`) |
| `039_showcase_achievements` | The showcase | 2026-10-20 | The showcase, the follows overview and Following answer 500 |
| `040_vault_points` | Vault Points | 2026-10-20 | The rankings, the header's level and the score refresh answer 500 (Following and profiles still load, without levels) |
| `041_steam_login` | `users.steam_login_id`, unique | pre 2026-10-21, prod 2026-10-22 | Steam sign-in and linking fail; nothing else reads the column |
| `042_steam_unlocks` | Every Steam unlock read | pre and prod 2026-10-22 | They only log; nothing fails |
| `043_ra_key_sealed` | RA keys sealed at rest | pre 2026-10-31, prod 2026-11-02 | Linking RA answers 500; reads still work |
| `044_admin_totp` | The admin's one-time codes | pre 2026-10-31, prod 2026-11-02 | The admin unlock answers 500 |
| `045_steam_playtime` | Hours per Steam game, to date games Steam does not (#113) | pre 2026-11-07, prod 2026-11-16 | Each owned-list read logs the missing table; dates come from kept unlocks and Steam's two-week minutes only, so a game with no achievements played more than two weeks ago stays undated. Nothing fails |
| `046_psn_verification` | `users.psn_verified_at`, `psn_verification_code`, `psn_verification_expires_at` and the partial unique index on `psnaccountid` where verified (#176) | pre 2026-11-15, prod 2026-11-16 | **Every signed-in request fails** (`userRecord` reads `psn_verified_at`), and the verification route and the rankings' PSN gate answer 500. Idempotent (`IF NOT EXISTS`), so a second run is harmless |
| `047_psn_account_pool` | The PSN service-account pool (#178): `psn_service_accounts`, `psn_account_leases`, `psn_account_stats`, `psn_alert_state`, `psn_sync_jobs`; copies `psn_credentials` into PSN-1 when the pool is empty | pre and prod 2026-11-16 (PSN-1 seeded in both from `psn_credentials`) | **Every PSN call fails** (the pool's tables are missing): PSN pages answer `not-configured` / 502, the admin PlayStation tab 500. Idempotent (`IF NOT EXISTS`, the copy only into an empty pool) |
| `048_psn_snapshots` | PSN snapshots (#179): `psn_players`, `psn_player_games`, `psn_player_trophies`, `psn_games`, `psn_trophies`, and indexes for the delta and the queue (`psn_sync_jobs_next`) | pre and prod 2026-11-16 (ahead of the code; production does not read them until #179 ships) | **Every PSN page answers 502** (the readers and the worker read these tables), linking PSN fails after the search, and the PSN score fill reads nothing. Idempotent (`IF NOT EXISTS`) |
| `049_psn_metrics` | PSN numbers (#180): `psn_account_stats.forbidden` and `.by_fn`, the `psn_timings` table (each Sony call and PSN page read, two days), `psn_sync_jobs.started_at` | pre and prod 2026-11-19 (ahead of the code; additive, nothing before #180 reads it) | **Every Sony call fails to record** (the lease's statement writes the new columns and table) and the admin numbers, the alerts and `/api/psn/status`'s position fail. Idempotent (`IF NOT EXISTS`) |
| `050_playtime_days` | Hours played per game and day, Steam and PlayStation (#208) | pre and prod 2026-11-21 (ahead of the code; additive, nothing reads it before #208) | Each Steam read and PSN enrichment logs the missing table; nothing fails, the hours just are not kept |
| `051_wrap` | The annual wrap's snapshots, `wrap_snapshots` (#172) | pre and prod 2026-11-21 (ahead of the code; additive, nothing reads it before #172) | The wrap's cron and admin build answer 500; nothing else reads it. Idempotent (`IF NOT EXISTS`) |
| `052_playtime_days_ra` | `playtime_days.source` accepts `'ra'` (RA hours, #227) | pre and prod 2026-11-22 (ahead of the code; only widens the check) | Every RA hours write fails the table's check and is logged; nothing else fails, the hours just are not kept |
| `053_collection_facts` | `score_games.rarest` and the `game_release` table (#171) | pre and prod 2026-11-22 (ahead of the code; additive) | `score_games` reads and writes of the score refresh fail (Vault Points stop updating) until the column exists: apply it before the code |
| `054_collection_hardness` | `score_games.hardness`: how hard a game's hardest earned achievement is, on the Vault Points' relative-rarity scale (#171) | pre and prod 2026-11-28 (ahead of the code; additive) | `score_games` reads and writes of the score refresh fail (Vault Points stop updating) until the column exists: apply it before the code. Idempotent (`IF NOT EXISTS`; the `UPDATE` marks games with no rarity) |
| `055_showcase_positions` | Normalize each showcase to zero-based places once (#242) | pre and prod 2026-12-19 (ahead of the code; pre already zero-based, prod's one showcase went from places 0,2,3,4 to 0,1,2,3). Do not run it again: it would close gaps people leave on purpose | A showcase reordered before #242 shows one place shifted right, and a full one shows its last item first |
| `056_drop_stack_factor` | Rebuilds `score_periods` from the stored unlocks and drops `score_games.stack_factor`: every copy of a game counts whole (#241) | **After** the code: pre when #241 reaches `develop`, prod only once the release is on `main` (until then production reads the column) | Run before the code: every ranking, Vault Points and best-period read answers 500. Idempotent (`IF EXISTS`) |

`—`: not written down in `CLAUDE.md` (the worklog archive may say). All of `041`–`044` are in production since the 1.7.0
release (2026-11-02).

## Environments (set up 2026-10-10)
**Keep Next at 16.4.3 or later (2026-11-01).** Up to 16.4.2 about 13 % of Vercel builds failed with `next/font/google queries have exactly one entry`: Google sometimes answers with `/l/font?kit=…&skey=…` URLs for Sofia Sans, and Turbopack split the query on the `&`. It has nothing to do with the commit being built. If it comes back, read the log before retrying (`npx vercel inspect dpl_… --logs`).

`develop` is served at `dev.cheevovault.com` (Vercel Preview, branch `develop`). `main` and
`develop` are protected on GitHub (PR required, no force-push). A third ruleset,
`pr description` (2026-10-14), requires the `pr-description` check to pass **and the
branch to be up to date with its base** before merging, on both; since 2026-10-23 it also
requires `linked-issue` (`CLAUDE.md` → Git → Issues).

- **Pre has its own database (2026-10-20):** a Neon branch of production, `preview`, read through
  `PREVIEW_DATABASE_URL` (`databaseUrl()` in `src/lib/db.js`), set in Vercel for **all Preview
  branches** (scoped to `develop` alone, a feature branch's preview would fall back to production)
  and in `.env.local`. It exists because the Neon integration owns `DATABASE_URL` for
  every environment and Vercel refuses a branch-scoped second one. Production ignores it whatever
  is set (`VERCEL_ENV`). Consequences: **every migration is applied twice** (pre first, production
  when the work reaches `main`); the branch drifts from production (Neon's "Reset from parent"
  copies production again, losing what pre had); it is a copy of real data, so treat it like
  production. **Until the variable is set somewhere, that place still uses production**: check
  before running anything destructive.
- **Demo users** for the rankings and public profiles: `node scripts/demo-rankings.mjs seed
  --follower=<username>` (and `clear`). It writes only to `PREVIEW_DATABASE_URL` and refuses when
  that is missing or the same host as `DATABASE_URL`. Never point it at production: `/rankings` is
  public. 30 hand-written personas (`scripts/demo-personas.mjs`, 2026-10-20; the five names the
  user chose stay), each with a twin (another name and picture), so 60; their points are multiplied
  by `SCALE` (30) so real users with big libraries are not all on top: no sign-in, kept out of the score refresh, found by their password mark
  (`MARK`), never by name. Their Steam/PSN accounts are made up, so their profiles work by
  **seeding `steam_cache`** under those accounts (never expiring) with real games' definitions
  taken from what pre already has cached for real users; points come from the real formula. If
  pre loses those cached games (a reset from production, an unlink), games drop out of the seed
  (it warns). No RA (the dev server does not read RA's DB cache; a made-up RA name may be real).
  PSN trophy lists only in English and Spanish. Their current streaks are set in `STREAKS` (`demo-personas.mjs`):
  reseed to bring them up to today, since a streak ends two days after the seed.
- Preview needs `NEXTAUTH_URL=https://dev.cheevovault.com` scoped to branch `develop`.
- **PSN pool variables (#178), in Vercel:**
  - `PSN_SECRET_KEY` (a long random string): **the same value in Production and Preview**, since pre is a Neon branch of
    production and a reset from parent copies production's sealed rows into it. Never change it once set: what was sealed
    with it cannot be opened again. Without it the pool seals from `NEXTAUTH_SECRET`, as before.
  - `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`: the owner's existing bot (the one Hermes polls) and their chat id, in every
    environment. Only production sends (vercel.json crons run on production deployments only): production's pool tagged
    `[PRO]` and pre's tagged `[PRE]`. The app only calls `sendMessage`.
  - **`PREVIEW_DATABASE_URL` also in Production**, with pre's value, so production's alerts can read pre's pool (read-only
    transactions, `src/lib/preDb.js`). `db.js` ignores it in production, so nothing else changes. Without it, pre's pool sends
    nothing (the owner can still ask pre's `/api/ops/psn/status`). Chosen over a GitHub Actions schedule calling pre's
    route: no second secret in GitHub, no dependence on pre's deployment protection, one place that sends.
  - `PSN_STATUS_TOKEN` (a long random string) in each environment, for `GET /api/ops/psn/status` (curl in `README.md`).
  - `PSN_NPSSO` can be emptied once `047` has run and PSN-1 shows in the panel.
