const { statSync } = require('node:fs')
const { join } = require('node:path')

// Steam, PSN and Xbox pictures are copied to public/mock-avatars/ by start.mjs, so a
// normal browser shows them. RA's stays a Playwright-only identifier: the app always
// puts RA's host in front of UserPic. Never include these files in the art downloader.
const urls = {
  ra: 'https://retroachievements.org/UserPic/completo.png',
  steam: '/mock-avatars/platform-steam.webp',
  psn: '/mock-avatars/platform-psn.webp',
  xbox: '/mock-avatars/platform-xbox.webp',
}

function platformAvatars(dir = join(__dirname, 'avatars')) {
  const files = new Map()
  for (const [source, url] of Object.entries(urls)) {
    const path = join(dir, 'platform-' + source + '.webp')
    if (statSync(path, { throwIfNoEntry: false })?.isFile()) files.set(url, path)
  }
  return {
    files,
    forUser(source, username) {
      const url = urls[source]
      return username === 'completo' && files.has(url) ? url : null
    },
  }
}

module.exports = { platformAvatars, ...platformAvatars() }
