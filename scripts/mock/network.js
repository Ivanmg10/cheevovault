const { readFile } = require('node:fs/promises')
const { artFile, isArtUrl } = require('./art.js')
const steam = require('./platforms/steam.js')
const igdb = require('./platforms/igdb.js')
const routers = new Map([
  ['retroachievements.org', require('./platforms/ra.js')],
  ['api.steampowered.com', steam],
  ['api.steamcmd.net', steam],
  ['store.steampowered.com', steam],
  ['api.xbl.io', require('./platforms/xbox.js')],
  ['api.igdb.com', igdb],
  ['id.twitch.tv', igdb],
])

function mockFetch(send, log) {
  return async (input, init) => {
    const url = new URL(input?.url ?? input)
    const { hostname, pathname } = url
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      // A local redirect must not turn into a native fetch to an external site.
      return send(input, { ...init, redirect: 'manual' })
    }
    const file = artFile(url.href)
    if (file) return new Response(await readFile(file), { headers: { 'content-type': 'image/webp' } })
    if (isArtUrl(url)) return new Response(null, { status: 404 })
    const response = routers.get(hostname)?.(url)
    if (response) {
      log('[mock] fixture ' + response.status + ' ' + hostname + pathname)
      return response
    }
    log('[mock] blocked ' + hostname + pathname)
    throw new TypeError('mock: blocked ' + hostname)
  }
}
module.exports = { mockFetch }
