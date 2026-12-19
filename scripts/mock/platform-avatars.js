const { statSync } = require('node:fs')
const { join } = require('node:path')
const { avatarDir } = require('./avatar-dir')

// start.mjs copies these pictures to public/mock-avatars/, so any browser shows them.
// Never include these files in the art downloader.
const urls = {
  ra: '/mock-avatars/platform-ra.webp',
  steam: '/mock-avatars/platform-steam.webp',
  psn: '/mock-avatars/platform-psn.webp',
  xbox: '/mock-avatars/platform-xbox.webp',
}

function platformAvatars(dir = avatarDir()) {
  const files = new Map()
  for (const [source, url] of Object.entries(urls)) {
    const path = join(dir, 'platform-' + source + '.webp')
    if (statSync(path, { throwIfNoEntry: false })?.isFile()) files.set(url, path)
  }
  return {
    dir,
    files,
    forUser(source, username) {
      const url = urls[source]
      return username === 'ivanxmarine' && files.has(url) ? url : null
    },
  }
}

module.exports = { platformAvatars, ...platformAvatars() }
