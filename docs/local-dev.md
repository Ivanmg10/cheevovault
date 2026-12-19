# Running CheevoVault locally

Use Node 24 and run `npm install` once in this worktree. Then run **`npm run local`**.
Open [the app](http://localhost:3000) for the database configured in `.env.local` or
[the mock](http://127.0.0.1:3100) for disposable data. The mock needs no keys or setup.
Keep the mock on `127.0.0.1` and the app on `localhost`, even with custom ports.
Browsers share cookies across ports on the same host, so the mock's automatic sign-in
could otherwise replace the app's session cookie. If you open the mock on `localhost`,
it redirects to the same URL on `127.0.0.1` before signing in.

| Command | Effect |
|---|---|
| `npm run local` | Start or reuse both servers in this folder. |
| `npm run local -- --only app` | Manage only the normal app. |
| `npm run local -- --only mock` | Manage only the mock and its in-memory database. |
| `npm run local:stop` or `npm run local -- --stop` | Stop both servers and free the mock database port. |
| `npm run local -- --stop --only mock` | Discard the mock database and leave the app running. Use `--only app` to stop just the app. |

**Reserve these ports.** The launcher can stop whatever listens on a selected port, even
another worktree's server. Set `PORT` (3000), `MOCK_PORT` (3100) and `MOCK_DB_PORT` (54329)
in the shell to change them. Use three distinct ports and the same settings when stopping.
To reset the mock, stop just the mock and start it again. Reusing it keeps your edits.

## What the launcher checks

For the app, the launcher keeps an existing `.env.local` or copies it from the first checkout
in `git worktree list --porcelain`. It prints the source path only. Check which database that
file selects before making changes. If neither checkout has the file, the launcher skips the
app and exits with status 1. The mock still starts if requested. For a first checkout, see
[Getting started](../README.md#getting-started).

The launcher prints the folder, each URL and its result, plus the five mock logins.
The app uses `.next` and the mock uses `.next-mock` so Next can hold both dev locks at once.

- **Started** means the port was free. The launcher removes stale locks whose PID has died.
- **Reused** means this folder's `<distDir>/dev/lock` names the port with a live PID and
  `GET /` passes within 60 seconds. Redirects are left alone. A status below 500 passes
  unless the body contains `Jest worker encountered`.
- **Restarted** means the port was occupied and either the lock or the health check failed,
  including a timeout. The launcher waits up to 10 seconds for a stopped port to clear.
  Before starting the mock it also clears any leftover PGlite listener.

Allow up to 180 seconds per new server for the first compile. The launcher exits with
status 0 when all requested servers are ready or 1 if any failed or was skipped. The servers
stay detached. **Agents should run the launcher once at task end.** Never start
`npm run dev` or `npm run dev:mock` as a child of an agent shell. When the call ends it
can kill Next's workers while the parent still holds the port and serves errors.

On Windows, read the output in `CheevoVault :3000 · <folder>` or
`CheevoVault :3100 mock · <folder>`. Reuse opens no window. On stop or restart,
`consoleOf` in [helpers.js](../scripts/local/helpers.js) finds the launching console
so the launcher closes it with the server tree. Elsewhere, install `lsof` for port
checks and read `.next/local.log` or `.next-mock/local.log`.

## View as another user

Open any mock route in a fresh browser context. The first visit signs you in as
**ivanxmarine**. Look for `[mock]` in the tab title and the coloured dot at bottom right.
Hover or focus to see the name. Click or tap to open **View as**, then pick a row
without entering a password. Escape or a click outside closes the menu.

| Choice | Mock password | Colour token | What to try |
|---|---|---|---|
| `ivanxmarine` | `marine2001` | `warning` | Admin, `/design`, four platforms, groups, pins, streak and rankings. |
| `nuevo` | `1234` | `success` | Welcome with no accounts linked. |
| `vacio` | `1234` | `platinum` | Linked RA, Steam and PSN with empty libraries. |
| `fallos` | `1234` | `danger` | RA 500, Steam 503 and PSN awaiting its first sync. |
| `amigo` | `1234` | `psn-light` | Public RA and Steam profile. |
| Signed out | — | `text-secondary` | Landing page and sign-in form without automatic sign-in. |

Choosing `nuevo` opens `/welcome`. All other choices open `/`. The choice persists in
localStorage as `cv-mock-persona`, even after a server restart. On load the client checks
the NextAuth session, signs out a different user and signs in as needed. After automatic
sign-in it reloads the route or follows a safe `next` from `/authPage` (default `/`).
If the session still differs, the menu shows an error and stops retrying. Pick again to retry.

Eight more profiles fill the rankings. Their names and passwords live in
[personas.js](../scripts/mock/personas.js). Only the five accounts above reach the switcher.
Compare current and previous weeks and months for those eight, `ivanxmarine` and `amigo`.
For `ivanxmarine`, look for Pikmin mastered and Metroid Prime beaten on RA, a platinum
and an unstarted PSN title, and Steam games at 100%, unstarted and without achievements.
Stardew Valley starts hidden. Xbox stays at two games for the admin.
The admin follows six people and has four followers, including two mutual follows.
The four groups include one with at least six games.

## What runs locally

[start.mjs](../scripts/mock/start.mjs) applies the base schema and migrations, seeds PGlite
in memory and points both database URLs at its loopback socket. On interrupt, termination
or Next exit, the mock cleans up the child processes and closes the socket and database.

- Server fetches use fixtures for RA, Steam, OpenXBL, IGDB and Twitch. PSN reads stored
  snapshots. Other external server fetches, including Sony, Resend and Telegram, are blocked.
  Google Fonts use local fallbacks.
- [art.js](../scripts/mock/art.js) maps image URLs through `scripts/mock/art/manifest.json`.
  The server returns local WebP bytes. A missing Steam size such as `header.jpg` can use
  another stored picture of the same app. An unresolved image on a known image host
  returns 404, avoiding a fetch exception and a 502 from `/api/image-proxy`.
- **Custom avatars are git-ignored.** Put them once in the main checkout's
  `scripts/mock/avatars/` or set `MOCK_AVATARS_DIR` in the shell. The override wins.
  Otherwise, any PNG, JPG or WebP in this worktree's avatar folder makes the mock use
  that folder for all avatars. Restart the mock and check `[mock] avatars from <dir>`.
  Use `<username>.png`, `.jpg` or `.webp` up to 512 KiB.
  For the admin's platform avatars use `platform-ra.webp`, `platform-steam.webp`,
  `platform-psn.webp` and `platform-xbox.webp`. Startup copies those into `public/mock-avatars/`.
- **The mock refuses to start with some pictures missing** (`missingAvatars`): every persona but
  `nuevo` and the four platform pictures. It names the missing ones and the folder. A folder with no
  pictures at all only warns (a fresh clone shows initials). They stay out of git on purpose: the
  repository is public and the pictures are not ours to publish.

## Playwright screenshots

Save screenshots in `.playwright-mcp/`. A browser can still request images directly from
public CDNs. For offline shots, install `routeArt` before navigation. It uses the same art
lookup, aborts unmatched external requests and blocks the Steam sign-in redirect.
For signed-out shots use a fresh context and set the choice before the first page loads.

```js
import { routeArt } from './scripts/mock/playwright-art.mjs'

const context = await browser.newContext({ serviceWorkers: 'block' })
await routeArt(context)
await context.addInitScript(() => localStorage.setItem('cv-mock-persona', 'signed-out'))
const page = await context.newPage()
await page.goto('http://127.0.0.1:3100/authPage')
await page.getByRole('button', { name: 'Mock mode, viewing as Signed out' }).waitFor()
await page.screenshot({ path: '.playwright-mcp/sign-in.png' })
await context.close()
```

For signed-in shots use a separate context without the init script and wait for the
signed-in content. To check the seed, run `node scripts/mock/verify.mjs`. For focused
tests use `npx jest scripts/local scripts/mock --coverage=false` because coverage thresholds
apply to the whole project.

## Refreshing fixtures

Startup uses the checked-in fixtures. To rebuild the landing data, run
`node scripts/mock/generate.mjs`. Two manual refresh scripts access public sites.
`node scripts/mock/generate-steam.mjs` refreshes Steam achievement lists and
`node scripts/mock/fetch-art.mjs` downloads artwork from public CDNs.
