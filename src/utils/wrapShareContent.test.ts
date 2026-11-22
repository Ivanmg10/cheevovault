import { en } from '@/translations/en'
import { es } from '@/translations/es'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { SHARE_PICKS } from './wrapShare'
import { artOf, artsOf, buildShareContent, SHARE_FOOT, textOf } from './wrapShareContent'
import { buildWrapView } from './wrapView'

const view = buildWrapView(wrapSnapshot(), 'UTC')
const make = (picks: Parameters<typeof buildShareContent>[1], name?: string | null, T = en, lang = 'en') => buildShareContent(view, picks, T, lang, name)
const only = (pick: Parameters<typeof buildShareContent>[1][number]) => make([pick]).blocks[0]

describe('the title', () => {
  test('is the username only when the name is picked and there is one', () => {
    expect(make(['achievements', 'name'], 'ivanxmarine').who).toBe('ivanxmarine')
    expect(make(['achievements'], 'ivanxmarine').who).toBe('My year in achievements')
    expect(make(['achievements', 'name'], null).who).toBe('My year in achievements')
  })

  test('says the year, in the year ink, with the site at the foot', () => {
    const content = make(['achievements'])
    expect(content.kicker).toBe('My 2026 in CheevoVault')
    expect(content.accent).toBe('#8ff3e5')
    expect(content.foot).toBe(SHARE_FOOT)
  })

  test('follows the language', () => {
    expect(make(['achievements'], null, es, 'es').kicker).toBe('Mi 2026 en CheevoVault')
  })
})

describe('the blocks', () => {
  test('achievements: the count, games played and new, and the platforms', () => {
    const b = only('achievements')
    expect(b.value?.text).toBe('2,102')
    expect(b.chips?.map((c) => c.n)).toEqual(['64', String(view.snapshot.gamesNew)])
    expect(b.line).toContain('RetroAchievements, PlayStation, Steam')
  })

  test('game: the game of the year with its cover and its days', () => {
    const b = only('game')
    expect(b.value?.text).toBe('Yu-Gi-Oh! Forbidden Memories')
    expect(b.art?.key).toBe('ra:1')
    expect(b.line).toMatch(/^121 achievements in \d+ days?, from /)
    expect(b.line).not.toMatch(/\.$/)
  })

  test('finished: the count, a ring colour per kind, in date order', () => {
    const b = only('finished')
    expect(b.value?.text).toBe('4 games at 100 %')
    expect(b.covers?.map((c) => c.art.key)).toEqual(['steam:302', 'ra:1', 'ra:2', 'psn:203'])
    expect(new Set(b.covers?.map((c) => c.ring)).size).toBeGreaterThan(1)
  })

  test('streak: its days on a tier-coloured plate, and when', () => {
    const b = only('streak')
    expect(b.tag?.text).toMatch(/^\d+ days$/)
    expect(b.tag?.bg).toMatch(/^rgba\(\d+,\d+,\d+,0\.16\)$/)
    expect(b.line).toMatch(/^From .+ to .+\.$/)
  })

  test('streak: a line that already ends in a full stop (a Russian date) is not doubled', () => {
    const ru = buildShareContent(view, ['streak'], { ...en, wrap: { ...en.wrap, rhythm: { ...en.wrap.rhythm, streakLine: 'From {from} to {to}.' } } }, 'ru').blocks[0]
    expect(ru.line).not.toMatch(/\.\.$/)
  })

  test('rarest: the share of players, the badge and the achievement', () => {
    const b = only('rarest')
    expect(b.value?.text).toBe('0.60 %')
    expect(b.art?.sources).toEqual([view.snapshot.rarest[0].badge])
    expect(b.line).toBe('Trapped in Time / Call of Duty: Black Ops II')
  })

  test('platforms: one bar per platform, the biggest full', () => {
    const b = only('platforms')
    expect(b.bars?.map((r) => r.name)).toEqual(['RetroAchievements', 'PlayStation', 'Steam'])
    expect(b.bars?.[0].width).toBe(100)
    expect(b.bars?.[0].pct).toBe('77 %')
  })

  test('ra, psn and steam say what only they have', () => {
    expect(only('ra').value?.text).toBe('90 % in hardcore')
    expect(only('ra').line).toBe('RetroRatio 2.85 / 26,288 true points')
    expect(only('psn').chips?.map((c) => [c.label, c.n])).toEqual([['Platinum', '3'], ['Gold', '17'], ['Silver', '52'], ['Bronze', '307']])
    expect(only('steam').chips?.map((c) => c.n)).toEqual(['2', '18.4 %'])
  })

  test('archetype: its name and line', () => {
    const b = only('archetype')
    expect(b.kicker).toBe('Your style')
    expect(b.value?.text).toBe(en.wrap.archetype.names[view.archetype])
    expect(b.line).toBe(en.wrap.archetype.lines[view.archetype])
  })

  test('a pick with no data is left out, never drawn empty', () => {
    const bare = buildWrapView(wrapSnapshot({ ra: undefined, psn: undefined, steam: undefined, rarest: [], completed: [] }), 'UTC')
    const content = buildShareContent(bare, ['ra', 'psn', 'steam', 'rarest', 'finished', 'achievements'], en, 'en')
    expect(content.blocks.map((b) => b.pick)).toEqual(['achievements'])
  })

  test('four blocks at most, in the image order, even if the caller passes more', () => {
    const content = make([...SHARE_PICKS])
    expect(content.blocks.map((b) => b.pick)).toEqual(['achievements', 'game', 'finished', 'streak'])
  })
})

describe('nothing private', () => {
  test('no id, key, email or pinned goal can be in it: only the title, the figures and public art', () => {
    const text = JSON.stringify(make([...SHARE_PICKS]))
    expect(text).not.toMatch(/raid|apikey|password|email|@|favorites|to get|por conseguir/i)
  })
})

describe('art', () => {
  test('a Steam cover is tried as the portrait, then the header, then the art of the snapshot', () => {
    const { sources } = artOf({ source: 'steam', id: 730, art: 'https://cdn.example/art.jpg' })
    expect(sources[0]).toContain('/730/library_600x900.jpg')
    expect(sources[1]).toContain('/730/header.jpg')
    expect(sources[2]).toBe('https://cdn.example/art.jpg')
  })

  test('another platform cover is the art of the snapshot, or nothing to try', () => {
    expect(artOf({ source: 'ra', id: 1, art: 'https://x/y.png' })).toEqual({ key: 'ra:1', sources: ['https://x/y.png'] })
    expect(artOf({ source: 'psn', id: 2, art: null }).sources).toEqual([])
  })

  test('what the route has to load is every cover once', () => {
    const content = make(['game', 'finished'])
    const keys = artsOf(content).map((a) => a.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toContain('ra:1')
  })
})

test('the letters of the image, for a font cut to them', () => {
  const letters = textOf(make(['achievements', 'name'], 'Ivan'))
  expect(letters).toContain('2')
  expect(letters).toContain('I')
  expect(new Set(letters).size).toBe(letters.length)
})
