import type { GameSource } from '@/types/game'
import type { TrophyGrade } from '@/types/psn'
import type { WrapCompletionKind } from '@/types/wrap'
import type { Translations } from '@/translations/en'
import { steamAssetUrl } from '@/lib/steamAssets'
import { formatDay } from '@/utils/dates'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { streakTier } from '@/utils/streakTier'
import { formatRarity } from '@/utils/steamFeed'
import { decimal, plural } from '@/utils/utils'
import { wrapYear } from '@/utils/wrap'
import { blocksOf, MAX_BLOCKS, type SharePick } from '@/utils/wrapShare'
import { fill, spanText } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'

/**
 * What the share image says, worked out as plain data from the wrap's view and the picks (docs/wrap-plan.md → The share image):
 * the route draws it (`lib/wrapShareImage.tsx`) and nothing else decides a line. Fixed colours on purpose: a picture drawn on
 * the server has no theme, and the platforms' and the streak's tiers keep their own hues, as everywhere.
 */
export type ShareArt = {
  key: string
  /** Where it may come from, best first: the route takes the first that loads. */
  sources: string[]
}
export type ShareChip = { n: string; label: string; color: string }
export type ShareBar = { name: string; pct: string; width: number; color: string }
export type ShareBlock = {
  pick: SharePick
  kicker: string
  kickerColor: string
  value?: { text: string; size: number; color: string }
  tag?: { text: string; ink: string; bg: string }
  line?: string
  chips?: ShareChip[]
  bars?: ShareBar[]
  /** Beside the text: a game's cover (`height` 170) or an achievement's badge. */
  art?: ShareArt
  covers?: { art: ShareArt; ring: string }[]
}
export type ShareContent = {
  year: number
  /** The year's ink on a dark ground, for what takes the accent. */
  accent: string
  kicker: string
  who: string
  band: ShareArt[]
  blocks: ShareBlock[]
  foot: string
}

export const SHARE_FOOT = 'cheevovault.com'

const MAIN = '#e1e4eb'
const HARDCORE = '#facc15'
const SOFTCORE = '#60a5fa'
const PLATINUM = '#7dd3fc'
const PLATFORM_HUE: Record<GameSource, { hue: string; ink: string }> = {
  ra: { hue: '#2a80c7', ink: '#86bdf0' },
  steam: { hue: '#66c0f4', ink: '#9ad5f8' },
  psn: { hue: '#0070d1', ink: '#86b9f0' },
  xbox: { hue: '#107c10', ink: '#7ccf7c' },
}
const GRADE_COLOR: Record<TrophyGrade, string> = { platinum: PLATINUM, gold: '#e5b53f', silver: '#b6b9c4', bronze: '#d0925e' }
const KIND_COLOR: Record<WrapCompletionKind, string> = { mastery: HARDCORE, completion: SOFTCORE, platinum: PLATINUM, perfect: HARDCORE }
const GRADES: TrophyGrade[] = ['platinum', 'gold', 'silver', 'bronze']
/** How many finished covers are asked for: the row keeps those that fit. */
const FINISHED_COVERS = 12

type ArtGame = { source: GameSource; id: number; art: string | null }

/** A game's cover, where it may come from: Steam's portrait first, then the snapshot's own art (RA's icon, Sony's, IGDB's). */
export function artOf(game: ArtGame): ShareArt {
  const sources = game.source === 'steam' ? [steamAssetUrl(game.id, 'cover'), steamAssetUrl(game.id, 'header'), game.art] : [game.art]
  return { key: `${game.source}:${game.id}`, sources: sources.filter((s): s is string => Boolean(s)) }
}

/** The achievement's badge as art; the key carries its url so two badges never share one. */
const badgeOf = (url: string): ShareArt => ({ key: `badge:${url}`, sources: [url] })

/** `rgb` of a tier colour ("56 189 248") mixed 72 % with the text colour, as the canvas draws a streak's ink. */
function mixInk(color: string): string {
  const text = [225, 228, 235]
  return `rgb(${color.split(' ').map((v, i) => Math.round(Number(v) * 0.72 + text[i] * 0.28)).join(',')})`
}

type Maker = (view: WrapView, T: Translations, lang: string, accent: string) => ShareBlock | null
const block = (pick: SharePick, kicker: string, kickerColor: string, rest: Partial<ShareBlock> = {}): ShareBlock => ({ pick, kicker, kickerColor, ...rest })

const MAKERS: Record<Exclude<SharePick, 'name'>, Maker> = {
  achievements: (view, T, lang, accent) => {
    const { year, snapshot } = view
    if (year.total <= 0) return null
    const names = view.platforms.map((s) => PLATFORM_NAME[s]).join(', ')
    return block('achievements', fill(T.wrap.share.image.achievements, { year: snapshot.year }), accent, {
      value: { text: year.total.toLocaleString(lang), size: 164, color: MAIN },
      chips: [
        { n: snapshot.gamesPlayed.toLocaleString(lang), label: T.wrap.year.gamesPlayed, color: MAIN },
        { n: snapshot.gamesNew.toLocaleString(lang), label: T.wrap.year.gamesNew, color: accent },
      ],
      line: `${plural(year.activeDays, T.wrap.plurals.activeDays, lang)} / ${names}`,
    })
  },
  game: (view, T, lang, accent) => {
    const top = view.byAchievements
    if (!top) return null
    const { game, span } = top
    const line = span
      ? `${game.unlocks.toLocaleString(lang)} ${fill(T.wrap.games.achievementsIn, { days: plural(span.days, T.plurals.days, lang), span: spanText(span.from, span.to, T.wrap, lang) }).replace(/\.$/, '')}`
      : plural(game.unlocks, T.plurals.achievements, lang)
    return block('game', T.wrap.share.image.game, accent, { value: { text: game.title, size: 60, color: MAIN }, art: artOf(game), line })
  },
  finished: (view, T, lang, accent) => {
    const { finished } = view
    if (!finished.length) return null
    const kinds = [...new Set(finished.map((g) => g.kind))]
    return block('finished', T.wrap.games.finished, accent, {
      value: { text: `${finished.length.toLocaleString(lang)} ${plural(finished.length, T.wrap.plurals.games100, lang)}`, size: 84, color: MAIN },
      covers: finished.slice(0, FINISHED_COVERS).map((g) => ({ art: artOf(g), ring: KIND_COLOR[g.kind] })),
      line: kinds.map((k) => T.wrap.games.kinds[k]).join(' / '),
    })
  },
  streak: (view, T, lang, accent) => {
    const streak = view.year.streak
    if (!streak) return null
    const tier = streakTier(streak.days)
    const rgb = tier.color.split(' ').join(',')
    return block('streak', T.wrap.share.image.streak, accent, {
      tag: { text: plural(streak.days, T.plurals.days, lang), ink: mixInk(tier.color), bg: `rgba(${rgb},0.16)` },
      line: fill(T.wrap.rhythm.streakLine, { from: formatDay(streak.start, lang), to: formatDay(streak.end, lang) }).replace(/\.\.$/, '.'),
    })
  },
  rarest: (view, T, lang, accent) => {
    const rare = view.snapshot.rarest[0]
    if (!rare) return null
    return block('rarest', T.wrap.share.image.rarest, accent, {
      value: { text: `${formatRarity(rare.rarity, lang)} %`, size: 120, color: MAIN },
      art: rare.badge ? badgeOf(rare.badge) : undefined,
      line: `${rare.title} / ${rare.gameTitle}`,
    })
  },
  platforms: (view, T, lang, accent) => {
    const { platforms, year } = view
    if (platforms.length < 2) return null
    const top = year.bySource[platforms[0]] ?? 1
    return block('platforms', T.wrap.year.where, accent, {
      bars: platforms.map((s) => ({
        name: PLATFORM_NAME[s],
        width: Math.round(((year.bySource[s] ?? 0) * 100) / top),
        pct: `${Math.max(1, Math.round(((year.bySource[s] ?? 0) * 100) / year.total))} %`,
        color: PLATFORM_HUE[s].hue,
      })),
    })
  },
  ra: (view, T, lang) => {
    const ra = view.snapshot.ra
    if (!ra || ra.unlocks <= 0) return null
    const ratio = ra.retroRatio === null ? [] : [`${T.wrap.platforms.ratioRetro} ${decimal(ra.retroRatio, lang, 2)}`]
    const truePoints = ra.truePoints > 0 ? [`${ra.truePoints.toLocaleString(lang)} ${T.profileStats.truePoints.toLowerCase()}`] : []
    return block('ra', PLATFORM_NAME.ra, PLATFORM_HUE.ra.ink, {
      value: { text: fill(T.wrap.platforms.hardcorePct, { pct: Math.round((ra.hardcore * 100) / ra.unlocks) }), size: 84, color: HARDCORE },
      line: [...ratio, ...truePoints].join(' / ') || undefined,
    })
  },
  psn: (view, T, lang) => {
    const psn = view.snapshot.psn
    if (!psn || !GRADES.some((g) => psn.grades[g] > 0)) return null
    return block('psn', PLATFORM_NAME.psn, PLATFORM_HUE.psn.ink, {
      chips: GRADES.map((g) => ({ n: psn.grades[g].toLocaleString(lang), label: T.psn[g], color: GRADE_COLOR[g] })),
    })
  },
  steam: (view, T, lang) => {
    const steam = view.snapshot.steam
    if (!steam || (steam.perfect <= 0 && steam.avgRarity === null)) return null
    const chips: ShareChip[] = []
    if (steam.perfect > 0) chips.push({ n: steam.perfect.toLocaleString(lang), label: T.wrap.platforms.perfect, color: MAIN })
    if (steam.avgRarity !== null) chips.push({ n: `${formatRarity(steam.avgRarity, lang)} %`, label: T.wrap.platforms.avgRarity, color: PLATFORM_HUE.steam.ink })
    return block('steam', PLATFORM_NAME.steam, PLATFORM_HUE.steam.ink, { chips })
  },
  archetype: (view, T, lang, accent) => {
    if (view.year.total <= 0) return null
    const id = view.archetype
    return block('archetype', T.wrap.archetype.kicker, accent, { value: { text: T.wrap.archetype.names[id], size: 84, color: MAIN }, line: T.wrap.archetype.lines[id] })
  },
}

/**
 * The image's content for these picks. Blocks come in the image's own order, a pick with no data is left out, and four at
 * most. `name` is the player's own username (the session's), or nothing: the title then says "My year in achievements".
 */
export function buildShareContent(view: WrapView, picks: readonly SharePick[], T: Translations, lang: string, name?: string | null): ShareContent {
  const year = view.snapshot.year
  const accent = wrapYear(year)?.inkDark ?? MAIN
  const blocks = blocksOf(picks)
    .map((pick) => MAKERS[pick as Exclude<SharePick, 'name'>](view, T, lang, accent))
    .filter((b): b is ShareBlock => b !== null)
    .slice(0, MAX_BLOCKS)
  return {
    year,
    accent,
    kicker: fill(T.wrap.share.image.kicker, { year }),
    who: picks.includes('name') && name ? name : T.wrap.share.image.anonymous,
    band: view.wall.map(artOf),
    blocks,
    foot: SHARE_FOOT,
  }
}

/** Every piece of art the content asks for, once each: what the route has to load. */
export function artsOf(content: ShareContent): ShareArt[] {
  const all = [...content.band, ...content.blocks.flatMap((b) => [...(b.art ? [b.art] : []), ...(b.covers ?? []).map((c) => c.art)])]
  return [...new Map(all.map((a) => [a.key, a])).values()]
}

/** Every letter the image draws, for a font that has to be cut to them (a language the main face has no glyphs for). */
export function textOf(content: ShareContent): string {
  const parts = [content.kicker, content.who, content.foot, String(content.year)]
  for (const b of content.blocks) {
    parts.push(b.kicker, b.value?.text ?? '', b.tag?.text ?? '', b.line ?? '', ...(b.chips ?? []).flatMap((c) => [c.n, c.label]), ...(b.bars ?? []).flatMap((r) => [r.name, r.pct]))
  }
  return [...new Set(parts.join(''))].join('')
}
