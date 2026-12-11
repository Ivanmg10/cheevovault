import type { CSSProperties } from 'react'

/**
 * Each wrap year has its own colour pair, drawn as a gradient (docs/wrap-plan.md → The year's colour). Every single
 * hue is already a streak tier or a platform, so a pair is what no other part of the site wears. The inks are what
 * text in the year's colour uses: one for the dark themes, one for the light ones (`themes.test.ts` holds both to AA
 * on every theme's ground). These are fixed colours on purpose, like a tier's hue: the one place a year's colour is written.
 */
export type WrapYear = {
  year: number
  /** Its name, for the owner and the docs; the page does not show it. */
  name: string
  /** The gradient's two ends. */
  a: string
  b: string
  inkDark: string
  inkLight: string
  /** The window the way in is shown: from 25 December of the year to 6 January of the next. */
  opens: string
  closes: string
}

const WINDOW = { opens: '12-25', closes: '01-06' }

// 2026 and 2028's light inks are a step darker than the plan's (#1f7a78, #8a6116): measured on the light themes' ground
// (#e5e7eb) they were 4.12 and 4.46, under AA; the plan's ratios were taken on white.
export const WRAP_YEARS: readonly WrapYear[] = [
  { year: 2026, name: 'Hielo', a: '#6ff0de', b: '#a9b6ff', inkDark: '#8ff3e5', inkLight: '#1d706e', ...WINDOW },
  { year: 2027, name: 'Aurora', a: '#ff6fae', b: '#ffb070', inkDark: '#ff8fbf', inkLight: '#b8336f', ...WINDOW },
  { year: 2028, name: 'Oro', a: '#f3d58c', b: '#d4a24a', inkDark: '#f3d58c', inkLight: '#865e15', ...WINDOW },
  { year: 2029, name: 'Atardecer', a: '#ffc46b', b: '#e86bff', inkDark: '#ffc46b', inkLight: '#8a4fa0', ...WINDOW },
  { year: 2030, name: 'Lima', a: '#d6f56b', b: '#6bf0b4', inkDark: '#d6f56b', inkLight: '#4d6b12', ...WINDOW },
  { year: 2031, name: 'Sandía', a: '#ff8a80', b: '#7cf0b8', inkDark: '#ff9d94', inkLight: '#a8362c', ...WINDOW },
]

/** The pair of a year, or null for a year that has none (the page is not drawn for it). */
export function wrapYear(year: number): WrapYear | null {
  return WRAP_YEARS.find((y) => y.year === year) ?? null
}

/** "#8ff3e5" as the "143 243 229" triplet the theme tokens use, so an alpha can be added (`rgb(var(--wrap-ink) / 0.15)`). */
export function hexTriplet(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}

/** `hex` a quarter of the way to `toward` ("#ffffff"), as a triplet: the step a hovered accent takes. */
function stepTriplet(hex: string, toward: string): string {
  const a = parseInt(hex.slice(1), 16)
  const b = parseInt(toward.slice(1), 16)
  const mix = (shift: number) => Math.round(((a >> shift) & 255) * 0.75 + ((b >> shift) & 255) * 0.25)
  return `${mix(16)} ${mix(8)} ${mix(0)}`
}

/**
 * The year's pair as custom properties for the wrap's root (`.wrap-root`, globals.css): `--wrap-ink` there is the dark
 * ink, or the light one inside a light theme, and `bg-wrap-gradient` and `text-wrap-ink` read them. The root also takes
 * the ink as the accent (`--accent`, globals.css), so the library's pieces inside it (kickers, the mark, bars, buttons) wear it.
 */
export function wrapStyle(year: WrapYear): CSSProperties {
  return {
    '--wrap-a': year.a,
    '--wrap-b': year.b,
    '--wrap-ink-dark': hexTriplet(year.inkDark),
    '--wrap-ink-light': hexTriplet(year.inkLight),
    '--wrap-hover-dark': stepTriplet(year.inkDark, '#ffffff'),
    '--wrap-hover-light': stepTriplet(year.inkLight, '#000000'),
  } as CSSProperties
}
