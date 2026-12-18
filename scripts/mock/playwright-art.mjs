import { fileURLToPath } from 'node:url'
import manifest from './art/manifest.json' with { type: 'json' }
import platformAvatars from './platform-avatars.js'

export async function routeArt(context) {
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    let target = url.href
    if (['localhost', '127.0.0.1'].includes(url.hostname)) {
      // Playwright only routes the first hop. Stop Steam's OpenID redirect here,
      // and answer the icon redirect and the image proxy from local art.
      const path = url.pathname.replace(/\/+/g, '/').replace(/\/$/, '')
      if (path === '/api/auth/steam') return route.abort('blockedbyclient')
      if (path === '/api/steam/icon') {
        target = 'https://cdn.akamai.steamstatic.com/steam/apps/' + url.searchParams.get('appid') + '/library_600x900.jpg'
      } else if (path === '/api/image-proxy') {
        target = url.searchParams.get('url')
      } else return route.continue()
    }
    const avatar = platformAvatars.files.get(target)
    if (avatar) return route.fulfill({ path: avatar, contentType: 'image/webp' })
    const file = manifest[target]
    if (!file) return route.abort('blockedbyclient')
    return route.fulfill({ path: fileURLToPath(new URL('./art/' + file, import.meta.url)), contentType: 'image/webp' })
  })
}
