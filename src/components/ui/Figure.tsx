import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { CountUp } from './CountUp'
import { Skeleton } from './Skeleton'
import { kickerClass } from './Kicker'
import { FIGURE_MARK } from './shape'

export type FigureTone = 'main' | 'muted' | 'accent' | 'hardcore' | 'softcore' | 'success' | 'info' | 'warning' | 'danger' | 'platinum' | 'steam' | 'psn' | 'xbox'
export type FigureLook = 'bare' | 'tile' | 'card' | 'display'

const TONES: Record<FigureTone, string> = {
  main: 'text-text-main',
  // A figure that says nothing yet (a 0): quieter than the ones beside it.
  muted: 'text-text-secondary',
  accent: 'text-accent',
  hardcore: 'text-hardcore',
  softcore: 'text-softcore',
  success: 'text-success',
  info: 'text-info',
  warning: 'text-warning',
  danger: 'text-danger',
  platinum: 'text-platinum',
  // A platform's own figure (its play time) in its colour, from its token.
  steam: 'text-steam',
  psn: 'text-psn',
  xbox: 'text-xbox',
}

// display: a figure that is the page's point (the annual wrap): its number in the display italic, big.
// bare: figures side by side with a "/" between them in the slanted design, none in the round one (#127, #164).
// Pressable: the mark lights in the accent and steps forward on hover and focus (#239).
// tile: a small centred box.
// card: the label on top, the figure big under it (a profile or platform card). `compact` is the platform cards' size.
const LOOKS = {
  bare: {
    box: 'group/figure relative pl-5.5 pr-3 py-1 flex flex-col gap-0.5 flex-1 min-w-24 rounded-tile',
    label: `${kickerClass()} font-semibold`,
    value: 'text-[1.75rem] leading-tight font-bold tabular-nums',
    skeleton: 'h-[1lh] w-16 max-w-full',
    press: 'text-left transition-colors focus-ring',
    pressMark: 'transition-[color,translate,opacity] duration-(--motion-hover) group-hover/figure:text-accent group-focus-visible/figure:text-accent motion-safe:group-hover/figure:translate-x-0.5 motion-safe:group-focus-visible/figure:translate-x-0.5 group-hover/figure:before:content-(--mark) group-focus-visible/figure:before:content-(--mark) group-first/figure:opacity-0 group-hover/figure:opacity-100 group-focus-visible/figure:opacity-100',
    pressLabel: 'transition-colors duration-(--motion-hover) group-hover/figure:text-text-main group-focus-visible/figure:text-text-main',
  },
  tile: {
    box: 'bg-bg-main rounded-tile p-2 flex flex-col items-center gap-0.5',
    label: 'text-xs text-text-secondary',
    value: 'text-sm font-bold',
    skeleton: 'h-[1lh] w-10',
    press: 'text-left hover:bg-ink/5 transition-colors focus-ring',
  },
  display: {
    box: 'flex flex-col gap-1 min-w-0',
    label: `${kickerClass()} font-semibold`,
    value: 'font-display italic font-extrabold leading-[0.9] pr-1 tabular-nums text-[clamp(2.5rem,5vw,5rem)] short:text-[2.5rem]',
    skeleton: 'h-[1lh] w-24 max-w-full',
    press: 'text-left focus-ring',
  },
  card: {
    box: 'bg-bg-main rounded-tile px-3 py-2.5 flex flex-col gap-0.5 min-w-0',
    label: 'text-[0.8125rem] text-text-secondary truncate',
    value: 'text-2xl leading-tight font-extrabold tabular-nums truncate',
    skeleton: 'h-[1lh] w-2/3',
    press: 'text-left hover:bg-ink/5 transition-colors focus-ring',
  },
}
// The display figure a size down (a banner's figures, not the page's point): same italic, smaller number.
const DISPLAY_COMPACT = { ...LOOKS.display, value: 'font-display italic font-extrabold leading-[0.9] pr-1 tabular-nums text-[clamp(1.75rem,2.6vw,2.75rem)] short:text-[1.75rem]' }
const COMPACT = { box: 'bg-bg-main rounded-tile px-3 py-2.5 flex flex-col min-w-0', label: 'text-xs text-text-secondary truncate', value: 'text-xl font-extrabold tabular-nums truncate' }

/**
 * Bare figures three to a row on a phone and side by side from sm (the home's activity row). A row
 * of bare figures that wraps draws no mark in front of a row's first figure (#134: it hung at the
 * edge); `FIGURES_BY_THREE_TO_LG` keeps three to a row until lg, then six (a profile's figures).
 */
export const FIGURES_BY_THREE = 'grid grid-cols-3 gap-y-3 sm:flex sm:flex-wrap sm:gap-3 max-sm:[&>:nth-child(3n+1)>[data-figure-mark]]:hidden'
export const FIGURES_BY_THREE_TO_LG = 'grid grid-cols-3 lg:grid-cols-6 gap-y-3 max-lg:[&>:nth-child(3n+1)>[data-figure-mark]]:hidden'

export type FigureProps = {
  label: string
  value: string | number
  /** A quiet line under the figure (not on `card`). */
  sub?: string
  look?: FigureLook
  /** The figure's colour, from the theme. */
  tone?: FigureTone
  /** A colour that is not a theme's (a streak tier's hue); wins over `tone`. */
  color?: string
  /** `card`: the smaller size of the account page's platform cards; `display`: a size down, for a banner's figures. */
  compact?: boolean
  /** Inside a `<dl>`: the label is its term, the figure its description. */
  term?: boolean
  /** Its figure is on its way: a block in its line, so the row does not move. */
  loading?: boolean
  href?: string
  onClick?: () => void
  /** Layout only. */
  className?: string
}

/**
 * A labelled number: `bare` (no box, the figures of a profile), `tile` (a
 * small box) or `card` (label first, the figure big). A number counts up on
 * `bare`; every look keeps its room while `loading`.
 */
export default function Figure({ label, value, sub, look = 'bare', tone = 'main', color, compact = false, term = false, loading = false, href, onClick, className = '' }: FigureProps) {
  const { lang } = useLanguage()
  const l = LOOKS[look]
  const pressableBare = look === 'bare' && (href || onClick)
  const text = compact ? (look === 'display' ? DISPLAY_COMPACT : COMPACT) : l
  const shown = typeof value !== 'number' ? value : look === 'bare' || look === 'display' ? <CountUp value={value} locale={lang} /> : value.toLocaleString(lang)
  const Label = term ? 'dt' : 'span'
  const Value = term ? 'dd' : 'span'
  const inner = (
    <>
      {look === 'bare' && <span aria-hidden="true" data-figure-mark className={`${FIGURE_MARK} absolute -left-0.5 top-1.5 text-[2.5rem] font-light leading-none text-accent/16 ${pressableBare ? LOOKS.bare.pressMark : 'group-first/figure:hidden'}`} />}
      <Label className={pressableBare ? `${text.label} ${LOOKS.bare.pressLabel}` : text.label}>{label}</Label>
      <Value className={`${text.value} ${color ? '' : TONES[tone]}`} style={color ? { color } : undefined}>
        {loading ? <Skeleton className={l.skeleton} /> : shown}
      </Value>
      {look !== 'card' && (sub ? <span className="text-xs text-text-secondary">{sub}</span> : loading && look === 'bare' && <span className="text-xs"><Skeleton className="h-[1lh] w-16" /></span>)}
    </>
  )
  const cls = `${compact && look !== 'display' ? COMPACT.box : l.box} ${className}`
  if (href) return <Link href={href} className={`${cls} ${l.press}`}>{inner}</Link>
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} ${l.press}`}>{inner}</button>
  return <div className={cls}>{inner}</div>
}
