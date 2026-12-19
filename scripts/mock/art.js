const { join } = require('node:path')
const manifest = require('./art/manifest.json')
const hosts = new Set(Object.keys(manifest).map(url => new URL(url).hostname))
// A Steam game's stored picture, for its other sizes that were not stored (header.jpg, capsules).
const steamApps = new Map()
for (const url of Object.keys(manifest)) {
  const app = /\/steam\/apps\/(\d+)\//.exec(url)?.[1]
  if (app && (!steamApps.has(app) || url.includes('header'))) steamApps.set(app, manifest[url])
}

function artFile(url) {
  if (Object.hasOwn(manifest, url)) return join(__dirname, 'art', manifest[url])
  const app = /steamstatic\.com|akamaihd\.net/.test(url) && /\/steam\/apps\/(\d+)\//.exec(url)?.[1]
  return app && steamApps.has(app) ? join(__dirname, 'art', steamApps.get(app)) : null
}

function isArtUrl({ hostname, pathname }) {
  return (hosts.has(hostname) && hostname !== 'retroachievements.org') ||
    (/\.(png|jpe?g|webp|gif|ico|avif)$/i.test(pathname) &&
      /(^|\.)(steamstatic\.com|akamaihd\.net|playstation\.net|retroachievements\.org)$/.test(hostname))
}

module.exports = { artFile, isArtUrl }
