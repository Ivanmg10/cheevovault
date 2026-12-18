import { registerHooks } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'

// Let Node 24 run the same converters and extensionless imports as the landing.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) return next(new URL('../../src/' + specifier.slice(2) + '.ts', import.meta.url).href, context)
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.')) return next(specifier + '.ts', context)
    return next(specifier, context)
  },
})

const { SAMPLE_GAMES } = await import('../../src/components/landing-page/landingSamples.ts')
const library = await import('../../src/components/landing-page/sample-library/landingLibrary.ts')
const epoch = '2026-01-01'
const games = { steam: [], ra: [], psn: [] }
for (const game of SAMPLE_GAMES) {
  const { appId, trophySet, raId, source } = game
  const data = appId ? { achievements: await library.loadSampleAchievements(appId, 'en', epoch) }
    : trophySet ? { achievements: await library.loadSampleTrophies(trophySet, 'en', epoch) }
      : await library.loadSampleRaGame(raId, 'en', epoch)
  // The snapshot reader queues a sync for any language missing from the set.
  if (trophySet) {
    for (const locale of ['en-US', 'es-ES', 'de-DE', 'fr-FR', 'it-IT', 'ja-JP', 'pl-PL', 'pt-PT', 'ru-RU']) {
      const localized = await library.loadSampleTrophies(trophySet, locale.slice(0, 2), epoch)
      for (const [i, trophy] of data.achievements.entries()) {
        trophy.texts ??= {}
        trophy.texts[locale] = [localized[i].name, localized[i].detail]
      }
    }
  }
  for (const a of data.achievements) {
    const date = a.dateEarned ?? a.earnedAt ?? a.DateEarned
    a.days = date ? (Date.parse(epoch) - Date.parse(date.slice(0, 10))) / 86400000 : null
    for (const key of ['dateEarned', 'earnedAt', 'DateEarned', 'DateEarnedHardcore']) delete a[key]
  }
  games[source].push({ ...game, ...data })
}

const dir = new URL('./fixtures/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [source, list] of Object.entries(games)) {
  writeFileSync(new URL(source + '.json', dir), JSON.stringify(list, null, 2) + '\n')
}
