import { spawn } from 'node:child_process'
import { waitForNext } from './child.js'
import { copyFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { schema } from './schema.mjs'
import { seed } from './seed.mjs'
import accounts from './personas.js'
import platformAvatars from './platform-avatars.js'
import { hasImages, missingAvatars } from './avatar-dir.js'

const here = path => fileURLToPath(new URL(path, import.meta.url))
function readPort(name, fallback) {
  const value = Number(process.env[name] ?? fallback)
  if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error('Invalid ' + name)
  return value
}

const port = String(readPort('MOCK_PORT', 3100))
const dbPort = readPort('MOCK_DB_PORT', 54329)
const url = 'http://127.0.0.1:' + port
const database = 'postgres://postgres:mock@127.0.0.1:' + dbPort + '/postgres'
const env = {
  ...process.env,
  ...accounts.mockEnv,
  DATABASE_URL: database, PREVIEW_DATABASE_URL: database,
  NEXTAUTH_SECRET: accounts.secret, NEXTAUTH_URL: url, NEXTAUTH_URL_INTERNAL: url,
  STEAM_API_KEY: 'mock', OPENXBL_API_KEY: 'mock', TWITCH_CLIENT_ID: 'mock',
  TWITCH_CLIENT_SECRET: 'mock', CRON_SECRET: 'mock', WRAP_PREVIEW: 'true',
  PSN_NPSSO: '', PSN_SECRET_KEY: '', PSN_STATUS_TOKEN: '', PSN_MODE: '', PSN_POOL_ENABLED: '',
  TELEGRAM_BOT_TOKEN: '', TELEGRAM_CHAT_ID: '', RESEND_API_KEY: '', EMAIL_FROM: '',
  NEXT_PUBLIC_GA_ID: '', NEXT_PUBLIC_CONTACT_EMAIL: '', REGISTRATION_OPEN: '', GOOGLE_SITE_VERIFICATION: '',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_FONT_GOOGLE_MOCKED_RESPONSES: here('fonts.js'),
  NODE_OPTIONS: '--require "' + here('fetch-preload.js').replaceAll('\\', '/') + '"',
}

const missing = missingAvatars(platformAvatars.dir, accounts.personas.map(p => p.username))
if (missing.length && hasImages(platformAvatars.dir)) {
  console.error('[mock] missing pictures in ' + platformAvatars.dir + ': ' + missing.join(', '))
  console.error('[mock] add them there (png, jpg or webp) or point MOCK_AVATARS_DIR at a folder that has them')
  process.exit(1)
}
if (missing.length) console.warn('[mock] WARNING: no pictures in ' + platformAvatars.dir + ', the mock shows initials')

const db = new PGlite()
const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: dbPort, maxConnections: 10 })
let listening = false
try {
  const count = await schema(db)
  console.log('[mock] avatars from ' + platformAvatars.dir)
  await seed(db)
  await mkdir(here('../../public/mock-avatars'), { recursive: true })
  for (const [src, file] of platformAvatars.files) await copyFile(file, here('../../public' + src))
  await server.start()
  listening = true
  console.log('[mock]', count, 'migrations, in memory at 127.0.0.1:' + dbPort, url)
  console.log('[mock] Use 127.0.0.1 for the mock and localhost for the app. Cookies are shared across ports on the same host.')
  console.table(accounts.personas.map(({ username, password, shows }) => ({ username, password, shows })))
  const child = spawn(process.execPath, [here('../../node_modules/next/dist/bin/next'), 'dev', '--turbopack', '-p', port, '-H', '127.0.0.1'], {
    env, stdio: 'inherit', detached: process.platform !== 'win32',
  })
  process.exitCode = await waitForNext(child)
} finally {
  try {
    if (listening) await server.stop()
  } finally {
    await db.close()
  }
}
