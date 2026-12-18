function localDatabase(value) {
  try {
    const url = new URL(value)
    return ['postgres:', 'postgresql:'].includes(url.protocol) &&
      ['localhost', '127.0.0.1'].includes(url.hostname) && !url.search
  } catch {
    return false
  }
}

for (const key of ['DATABASE_URL', 'PREVIEW_DATABASE_URL']) {
  if (!localDatabase(process.env[key])) {
    console.error('[mock] refusing unsafe or missing ' + key + ' (expected localhost or 127.0.0.1)')
    process.exit(1)
  }
}

globalThis.fetch = require('./network.js').mockFetch(globalThis.fetch, console.log)

if (process.send && process.argv[1] === require.resolve('next/dist/bin/next')) {
  process.on('message', message => {
    if (message === 'mock:stop') process.emit('SIGTERM')
  })
  process.channel.unref()
}

// pg can split a parameterized query over multiple socket writes. PGlite has
// one unnamed portal, so keep each app pool on a single connection.
const pg = require('pg')
const database = process.env.DATABASE_URL
pg.Pool = class MockPool extends pg.Pool {
  constructor(options) {
    if (options?.connectionString !== database) throw new Error('[mock] refused a different database')
    super({ connectionString: database, max: 1, ssl: false })
  }
}
module.exports = { localDatabase }
