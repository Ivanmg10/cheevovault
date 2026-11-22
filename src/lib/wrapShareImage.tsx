import type { CSSProperties } from 'react'
import { hexTriplet } from '@/utils/wrap'
import { fitCovers } from '@/utils/wrapShare'
import type { ShareArt, ShareBlock, ShareContent } from '@/utils/wrapShareContent'
import type { ResolvedArt } from '@/lib/wrapShareAssets'

/**
 * The share image's picture, as the approved canvas ("V5-imagen", 1080 x 1920, tinted with the year's pair) draws it, in the
 * subset of CSS the renderer speaks (flexbox only, every box `display: flex`). It only lays out what `buildShareContent` says and
 * what `loadArt` found: no figure is worked out here. Fixed colours on purpose: a picture drawn on the server has no theme.
 */
export const SHARE_SIZE = { width: 1080, height: 1920 } as const

const BG = '#0f1014'
const CARD = '#17181e'
const MAIN = '#e1e4eb'
const SOFT = '#c9cdd6'
const ART_SHADOW = '0 0 0 2px rgba(255,255,255,0.12), 0 24px 60px rgba(0,0,0,0.5)'
const COVER_BAND = { height: 190, width: 920, gap: 16 }
const COVER_ROW = { height: 112, width: 840, gap: 12 }
const ART_HEIGHT = 170
const ART_MAX_WIDTH = 300

type Arts = Map<string, ResolvedArt>
type Fonts = { body: string; display: string }

const flex = (extra: CSSProperties = {}): CSSProperties => ({ display: 'flex', ...extra })

/** The art that loaded, in order, with its ratio: what a row fits covers from. */
const loaded = (list: ShareArt[], arts: Arts) => list.flatMap((a) => { const art = arts.get(a.key); return art ? [{ ...art, key: a.key, ratio: art.width / art.height }] : [] })

function Img({ art, height, style }: { art: ResolvedArt; height: number; style?: CSSProperties }) {
  const width = Math.round((height * art.width) / art.height)
  return <img src={art.src} width={width} height={height} alt="" style={{ borderRadius: 16, boxShadow: ART_SHADOW, ...style }} />
}

function SideArt({ art }: { art: ResolvedArt }) {
  const ratio = art.width / art.height
  const height = Math.round(Math.min(ART_HEIGHT, ART_MAX_WIDTH / ratio))
  return <Img art={art} height={height} />
}

function Tag({ tag, display }: { tag: NonNullable<ShareBlock['tag']>; display: string }) {
  return (
    <div style={flex({ alignSelf: 'flex-start', position: 'relative', alignItems: 'center', padding: '4px 30px', fontFamily: display, fontStyle: 'italic', fontWeight: 800, fontSize: 92, lineHeight: 1, color: tag.ink })}>
      <div style={flex({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 18, transform: 'skewX(-12deg)', background: tag.bg })} />
      <div style={flex({ position: 'relative' })}>{tag.text}</div>
    </div>
  )
}

function Chips({ chips, display }: { chips: NonNullable<ShareBlock['chips']>; display: string }) {
  return (
    <div style={flex({ flexWrap: 'wrap', gap: '14px 64px', marginTop: 18, paddingTop: 20, borderTop: '2px solid rgba(255,255,255,0.16)' })}>
      {chips.map((c) => (
        <div key={c.label} style={flex({ flexDirection: 'column' })}>
          <div style={flex({ fontFamily: display, fontStyle: 'italic', fontWeight: 800, fontSize: 76, lineHeight: 0.9, color: c.color })}>{c.n}</div>
          <div style={flex({ fontSize: 22, fontWeight: 700, color: SOFT })}>{c.label}</div>
        </div>
      ))}
    </div>
  )
}

function Bars({ bars }: { bars: NonNullable<ShareBlock['bars']> }) {
  return (
    <div style={flex({ flexDirection: 'column', gap: 12, marginTop: 6 })}>
      {bars.map((r) => (
        <div key={r.name} style={flex({ alignItems: 'center', gap: 16, fontSize: 26, fontWeight: 700 })}>
          <div style={flex({ width: 290 })}>{r.name}</div>
          <div style={flex({ flex: 1, height: 20, borderRadius: 7, background: 'rgba(255,255,255,0.08)' })}>
            <div style={flex({ height: 20, width: `${r.width}%`, borderRadius: 7, background: r.color })} />
          </div>
          <div style={flex({ width: 100, justifyContent: 'flex-end' })}>{r.pct}</div>
        </div>
      ))}
    </div>
  )
}

function Covers({ covers, arts }: { covers: NonNullable<ShareBlock['covers']>; arts: Arts }) {
  const ringOf = new Map(covers.map((c) => [c.art.key, c.ring]))
  const row = fitCovers(loaded(covers.map((c) => c.art), arts), COVER_ROW.height, COVER_ROW.width, COVER_ROW.gap)
  return (
    <div style={flex({ alignItems: 'flex-end', gap: COVER_ROW.gap, marginTop: 8 })}>
      {row.map((art) => (
        <Img key={art.key} art={art} height={COVER_ROW.height} style={{ borderRadius: 10, boxShadow: `0 0 0 3px ${ringOf.get(art.key)}` }} />
      ))}
    </div>
  )
}

function Block({ block, arts, fonts }: { block: ShareBlock; arts: Arts; fonts: Fonts }) {
  const art = block.art && arts.get(block.art.key)
  const { value } = block
  return (
    <div style={flex({ position: 'relative', flexShrink: 0, alignItems: 'center', gap: 28, padding: '24px 34px', borderRadius: 30, background: CARD })}>
      {art && <SideArt art={art} />}
      <div style={flex({ flex: 1, minWidth: 0, flexDirection: 'column', gap: 8 })}>
        <div style={flex({ fontSize: 26, fontWeight: 700, color: block.kickerColor })}>{block.kicker}</div>
        {block.tag && <Tag tag={block.tag} display={fonts.display} />}
        {value && <div style={flex({ fontFamily: fonts.display, fontStyle: 'italic', fontWeight: 800, fontSize: value.size, lineHeight: 0.9, color: value.color })}>{value.text}</div>}
        {block.line && <div style={flex({ fontSize: 26, color: SOFT })}>{block.line}</div>}
        {block.chips && <Chips chips={block.chips} display={fonts.display} />}
        {block.bars && <Bars bars={block.bars} />}
        {block.covers && <Covers covers={block.covers} arts={arts} />}
      </div>
    </div>
  )
}

/** A long name keeps to the page: its size steps down with its length. */
const whoSize = (who: string) => (who.length > 18 ? 64 : who.length > 12 ? 84 : 104)

export default function WrapShareImage({ content, arts, fonts }: { content: ShareContent; arts: Arts; fonts: Fonts }) {
  const { accent } = content
  const band = fitCovers(loaded(content.band, arts), COVER_BAND.height, COVER_BAND.width, COVER_BAND.gap)
  return (
    <div style={flex({ position: 'relative', flexDirection: 'column', gap: 18, width: SHARE_SIZE.width, height: SHARE_SIZE.height, padding: '84px 80px 80px', overflow: 'hidden', background: BG, color: MAIN, fontFamily: fonts.body })}>
      <div style={flex({ position: 'absolute', right: -30, bottom: -120, fontFamily: fonts.display, fontStyle: 'italic', fontWeight: 800, fontSize: 560, lineHeight: 1, color: `rgba(${hexTriplet(accent).split(' ').join(',')},0.06)` })}>{String(content.year)}</div>
      <div style={flex({ position: 'relative', flexDirection: 'column', gap: 10 })}>
        <div style={flex({ fontSize: 30, fontWeight: 700, color: accent })}>{content.kicker}</div>
        <div style={flex({ fontFamily: fonts.display, fontStyle: 'italic', fontWeight: 800, fontSize: whoSize(content.who), lineHeight: 0.9 })}>{content.who}</div>
      </div>
      {band.length > 0 && (
        <div style={flex({ position: 'relative', flexShrink: 0, alignItems: 'flex-end', gap: COVER_BAND.gap })}>
          {band.map((art) => (
            <Img key={art.key} art={art} height={COVER_BAND.height} />
          ))}
        </div>
      )}
      {content.blocks.map((block) => (
        <Block key={block.pick} block={block} arts={arts} fonts={fonts} />
      ))}
      <div style={flex({ position: 'relative', flexShrink: 0, marginTop: 'auto', alignSelf: 'center', alignItems: 'center', gap: 14, height: 76, padding: '0 40px', borderRadius: 999, background: CARD, border: '1px solid rgba(255,255,255,0.1)', fontSize: 26, fontWeight: 700 })}>
        <div style={flex({ color: accent })}>/</div>
        <div style={flex()}>{content.foot}</div>
      </div>
    </div>
  )
}
