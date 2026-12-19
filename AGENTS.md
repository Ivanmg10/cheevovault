# Agents

Read [`CLAUDE.md`](CLAUDE.md) first: the rules every task obeys. The docs index is
[`docs/README.md`](docs/README.md); read the area's doc before working in it and update it
when behaviour changes. What each session did: [`docs/worklog.md`](docs/worklog.md).

Start servers only with `npm run local` once at task end, never per message. It reuses healthy servers. Never run `npm run dev` or `npm run dev:mock` as an agent shell child. See [Local development](docs/local-dev.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
