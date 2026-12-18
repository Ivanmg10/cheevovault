import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import catalog from './catalog.js'
import { steamAssetUrl } from '../../src/lib/steamAssets.ts'
import { raBadgeUrl, raImageUrl } from '../../src/utils/raAssets.ts'

const { ra, steam, psn } = catalog
const dir = new URL('./art/', import.meta.url)
await mkdir(dir, { recursive: true })
const jobs = new Map()
for (const { cover } of catalog.xbox) jobs.set(cover, [cover])
for (const g of [...steam, ...psn, ...ra]) {
  jobs.set(g.cover, [g.cover])
  if (g.art) jobs.set(g.art, [g.art])
  if (g.raId) jobs.get(g.cover).push(raImageUrl(new URL(g.cover).pathname))
  for (const a of g.achievements) {
    const url = a.iconUrl ?? a.badgeUrl ?? raBadgeUrl(a.BadgeName)
    if (url) jobs.set(url, [url])
  }
}
for (const id of [...steam.map(g => g.appId), 1240440]) {
  for (const kind of ['header', 'cover', 'hero', 'logo']) {
    const url = steamAssetUrl(id, kind)
    jobs.set(url, kind === 'cover' ? [url, steamAssetUrl(id, 'cover2x')] : [url])
  }
}
const fixtureJobs = jobs.size
// The sign-in's and the landing's art wall (src/utils/artWall.ts): read as text,
// since it imports through the '@/' alias, which Node does not resolve.
const wall = await readFile(new URL('../../src/utils/artWall.ts', import.meta.url), 'utf8')
const section = name => wall.slice(wall.indexOf('const ' + name), wall.indexOf(']', wall.indexOf('const ' + name)))
for (const url of wall.match(/https:\/\/media\.retroachievements\.org\/Images\/\d+\.png/g)) jobs.set(url, [url, url.replace('//media.', '//')])
for (const [name, kind] of [['STEAM_APP_IDS', 'cover'], ['STEAM_HEADER_IDS', 'header']]) {
  for (const [, id] of section(name).matchAll(/^\s+(\d+),/gm)) {
    const url = steamAssetUrl(Number(id), kind)
    if (!jobs.has(url)) jobs.set(url, [url])
  }
}
const wallOnly = new Set([...jobs.keys()].slice(fixtureJobs))
const manifest = {}
const previous = await import('./art/manifest.json', { with: { type: 'json' } }).then(m => m.default, () => ({}))
const queue = [...jobs]
async function worker() {
  while (queue.length) {
    const [url, aliases] = queue.shift()
    try {
      if (process.argv.includes('--missing') && previous[url]) {
        for (const alias of aliases) manifest[alias] = previous[url]
        continue
      }
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw Error(String(response.status))
      const file = createHash('sha256').update(url).digest('hex').slice(0, 16) + '.webp'
      const size = /community_assets/.test(url) ? 56 : /Badge|trophy|steamcommunity/i.test(url) ? 80 : wallOnly.has(url) ? 200 : 420
      const bytes = await sharp(Buffer.from(await response.arrayBuffer()))
        .resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer()
      await writeFile(new URL(file, dir), bytes)
      for (const alias of aliases) manifest[alias] = file
    } catch (error) {
      console.error(url, error.cause?.code ?? error.message)
      process.exitCode = 1
    }
  }
}

await Promise.all(Array.from({ length: 8 }, worker))
console.log(Object.keys(manifest).length, 'URLs')
if (!process.exitCode) await writeFile(new URL('manifest.json', dir), JSON.stringify(manifest, Object.keys(manifest).sort(), 2) + '\n')
