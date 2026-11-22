import { allowedImageUrl } from '@/app/api/image-proxy/route'
import type { Lang } from '@/utils/languages'
import type { ShareArt } from '@/utils/wrapShareContent'

/**
 * What the share image's route loads before it draws (docs/wrap-plan.md → The share image): the fonts and the covers. Either
 * may fail, and the image is drawn all the same: a cover that does not load is left out, a font that does not load is the
 * renderer's default. Nothing here is ever fatal.
 */
const TIMEOUT_MS = 4_000
const MAX_ART_BYTES = 2 * 1024 * 1024
const MAX_FONT_BYTES = 3 * 1024 * 1024
/** Only our own hosts' answers are ever fetched: these art hosts (the image proxy's list), or Google's font files. */
const ORIGIN = 'https://cheevovault.com'

export type ResolvedArt = { src: string; width: number; height: number }

/** The size of a PNG, JPEG or GIF from its first bytes; null for anything else (the renderer cannot draw a WebP). */
export function imageSize(bytes: Uint8Array): { width: number; height: number } | null {
  const u16 = (at: number) => (bytes[at] << 8) | bytes[at + 1]
  const u32 = (at: number) => ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { width: u32(16), height: u32(20) }
  if (bytes.length > 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return { width: bytes[6] | (bytes[7] << 8), height: bytes[8] | (bytes[9] << 8) }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    // Walk the segments to the frame header (SOF0 to SOF15 but DHT, JPG and DAC): its height then width.
    for (let at = 2; at + 9 < bytes.length; ) {
      if (bytes[at] !== 0xff) return null
      const marker = bytes[at + 1]
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { width: u16(at + 7), height: u16(at + 5) }
      at += 2 + u16(at + 2)
    }
  }
  return null
}

const mimeOf = (bytes: Uint8Array) => (bytes[0] === 0x89 ? 'image/png' : bytes[0] === 0x47 ? 'image/gif' : 'image/jpeg')

/** The bytes of a response, or null when it is not a success or is longer than `max`. */
async function bytesOf(res: Response, max: number): Promise<Uint8Array | null> {
  if (!res.ok || Number(res.headers.get('content-length') ?? 0) > max) return null
  const bytes = new Uint8Array(await res.arrayBuffer())
  return bytes.length > 0 && bytes.length <= max ? bytes : null
}

async function loadOne(sources: string[]): Promise<ResolvedArt | null> {
  for (const source of sources) {
    // Only the platforms' image hosts, over https and never a redirect off them: the snapshot is ours, but the rule is the proxy's.
    const url = allowedImageUrl(source, ORIGIN)
    if (!url || url.origin === ORIGIN) continue
    try {
      const bytes = await bytesOf(await fetch(url, { redirect: 'error', headers: { cookie: '' }, signal: AbortSignal.timeout(TIMEOUT_MS) }), MAX_ART_BYTES)
      const size = bytes && imageSize(bytes)
      if (bytes && size && size.width > 0 && size.height > 0) return { src: `data:${mimeOf(bytes)};base64,${Buffer.from(bytes).toString('base64')}`, ...size }
    } catch {
      // A slow or refused picture: the next source, or none.
    }
  }
  return null
}

/** Each art by its key, with its pixels as a data URI and its real size; the ones that did not load are not in the map. */
export async function loadArt(arts: ShareArt[]): Promise<Map<string, ResolvedArt>> {
  const found = await Promise.all(arts.map(async (a) => [a.key, await loadOne(a.sources)] as const))
  return new Map(found.filter((f): f is [string, ResolvedArt] => f[1] !== null))
}

export type ShareFont = { name: string; data: ArrayBuffer; weight: 400 | 700 | 800; style: 'normal' | 'italic' }

const FONTS_CSS = 'https://fonts.googleapis.com/css2'
const MAIN_FONTS = 'family=Barlow:wght@400;700&family=Barlow+Condensed:ital,wght@1,800'
/** Barlow has no Cyrillic or Japanese: those languages add a face cut to the letters the image uses. */
const FALLBACK_FAMILY: Partial<Record<Lang, string>> = { ru: 'Noto+Sans', ja: 'Noto+Sans+JP' }

type Face = { family: string; weight: number; style: string; url: string }

/** The faces a Google Fonts stylesheet declares (it answers TrueType to a client that sends no browser agent). */
export function parseFaces(css: string): Face[] {
  return [...css.matchAll(/@font-face\s*{([^}]*)}/g)].flatMap(([, body]) => {
    const family = /font-family:\s*'?([^';]+)'?/.exec(body)?.[1]
    const url = /url\(([^)]+)\)/.exec(body)?.[1]
    if (!family || !url) return []
    return [{ family, url, weight: Number(/font-weight:\s*(\d+)/.exec(body)?.[1] ?? 400), style: /font-style:\s*(\w+)/.exec(body)?.[1] ?? 'normal' }]
  })
}

async function loadFaces(query: string): Promise<ShareFont[]> {
  const css = await fetch(`${FONTS_CSS}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!css.ok) throw new Error(`fonts css ${css.status}`)
  const faces = parseFaces(await css.text()).filter((f) => new URL(f.url).hostname === 'fonts.gstatic.com')
  const fonts = await Promise.all(
    faces.map(async (f) => {
      const bytes = await bytesOf(await fetch(f.url, { signal: AbortSignal.timeout(TIMEOUT_MS) }), MAX_FONT_BYTES)
      return bytes ? { name: f.family, data: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, weight: f.weight as ShareFont['weight'], style: f.style as ShareFont['style'] } : null
    }),
  )
  return fonts.filter((f): f is ShareFont => f !== null)
}

let mainFonts: Promise<ShareFont[]> | null = null

/** The fonts the image is drawn with, the same for everyone: loaded once, and asked again after a failure. */
function loadMainFonts(): Promise<ShareFont[]> {
  mainFonts ??= loadFaces(MAIN_FONTS).catch((err) => {
    mainFonts = null
    throw err
  })
  return mainFonts
}

/**
 * Barlow and Barlow Condensed, plus a face for the languages Barlow lacks, cut to `text`. A font that cannot be had is left
 * out: the renderer's own default draws instead, so the image never fails for a font.
 */
export async function loadFonts(lang: Lang, text: string): Promise<ShareFont[]> {
  const family = FALLBACK_FAMILY[lang]
  const [main, extra] = await Promise.all([
    loadMainFonts().catch((err) => (console.error('[wrap share] fonts', err), [] as ShareFont[])),
    family ? loadFaces(`family=${family}:wght@400;700&text=${encodeURIComponent(text)}`).catch((err) => (console.error('[wrap share] fallback font', err), [] as ShareFont[])) : [],
  ])
  return [...main, ...extra]
}

/** The font stack the image asks for: the languages Barlow lacks name their own face after it. */
export const fontStack = (lang: Lang): string => ['Barlow', FALLBACK_FAMILY[lang]?.replace(/\+/g, ' '), 'sans-serif'].filter(Boolean).join(', ')
export const displayStack = (lang: Lang): string => ['Barlow Condensed', 'Barlow', FALLBACK_FAMILY[lang]?.replace(/\+/g, ' '), 'sans-serif'].filter(Boolean).join(', ')
