const { statSync } = require('node:fs')
const { join } = require('node:path')

// These URLs are identifiers for Playwright only. Never include these files
// in the public art downloader or its manifest.
const urls = {
  ra: 'https://retroachievements.org/UserPic/mock_completo.png',
  steam: 'https://avatars.steamstatic.com/mock_completo_full.jpg',
  psn: 'https://image.api.playstation.com/avatar/mock_completo.png',
  xbox: 'https://images-eds-ssl.xboxlive.com/avatar/mock_completo.png',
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
      return username === 'mock_completo' && files.has(url) ? url : null
    },
  }
}

module.exports = { platformAvatars, ...platformAvatars() }
