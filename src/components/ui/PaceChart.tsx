import type { ReactNode } from 'react'
import ChartTip, { ChartHits } from './ChartTip'

const W = 600
const H = 150

/**
 * A running total against a whole one (this month so far against all of last month): the whole as a dashed grey
 * line, the current in the accent over a soft area, a dot where it stands today with `todayLabel` beside it, and
 * `endLabel` at the end of the whole. Days run across (1 to the longer of the two). Decorative: the card says the
 * numbers in words. `axis` is what is written under it, and `legend` names the two lines. With `day`, every day is a
 * hit across the whole height: looked at, it draws its guide and both lines' dots and says what `day` gives.
 */
export default function PaceChart({
  current,
  whole,
  length,
  todayLabel,
  endLabel,
  axis,
  legend,
  label,
  day,
}: {
  /** Added up day by day, up to today. */
  current: number[]
  /** Added up day by day, the whole period. */
  whole: number[]
  /** How many days across. */
  length: number
  todayLabel: ReactNode
  endLabel: ReactNode
  axis: ReactNode[]
  legend: [string, string]
  /** The chart's name, for its row of hits. */
  label?: string
  /** What a day says when it is looked at (0 is the 1st). */
  day?: (i: number) => { label: string; tip: ReactNode }
}) {
  const days = Math.max(length, whole.length, current.length, 2)
  const top = Math.max(1, ...current, ...whole) * 1.12
  const x = (i: number) => (i / (days - 1)) * W
  const y = (v: number) => H - (v / top) * H
  const line = (values: number[]) => values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const last = current.length - 1
  const at = { left: last >= 0 ? (x(last) / W) * 100 : 0, top: last >= 0 ? (y(current[last]) / H) * 100 : 100 }
  const area = last >= 0 ? `0,${H} ${line(current)} ${x(last).toFixed(1)},${H}` : ''

  return (
    <div className="flex flex-col gap-2.5 min-w-0">
      <div className="relative h-[150px]">
        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <line x1="0" y1={H} x2={W} y2={H} className="stroke-ink/10" vectorEffect="non-scaling-stroke" />
          <polyline points={line(whole)} fill="none" className="stroke-ink/30" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
          <polygon points={area} className="fill-accent/15" />
          <polyline points={line(current)} fill="none" className="stroke-accent enter-rise" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {last >= 0 && (
          <>
            <span aria-hidden="true" className="absolute size-2.5 -ml-[5px] -mt-[5px] rounded-full bg-accent shadow-[0_0_0_4px_var(--color-bg-card)]" style={{ left: `${at.left}%`, top: `${at.top}%` }} />
            {/* Beside the dot, on whichever side has room. */}
            <span
              aria-hidden="true"
              className={`absolute -mt-7 whitespace-nowrap text-xs font-bold text-text-main ${at.left > 65 ? '-translate-x-full -ml-2.5' : 'ml-2.5'}`}
              style={{ left: `${at.left}%`, top: `${at.top}%` }}
            >
              {todayLabel}
            </span>
          </>
        )}
        <span aria-hidden="true" className="absolute right-0 -mt-6 whitespace-nowrap text-[11px] text-text-secondary" style={{ top: `${(y(whole.at(-1) ?? 0) / H) * 100}%` }}>
          {endLabel}
        </span>
        {day && (
          <ChartHits label={label ?? ''} className="absolute inset-0">
            {Array.from({ length: days }, (_, i) => {
              const hit = day(i)
              const dot = (v: number | undefined, tone: string) =>
                v === undefined ? null : <span aria-hidden="true" className={`absolute left-1/2 size-2 -ml-1 -mt-1 rounded-full ${tone}`} style={{ top: `${(y(v) / H) * 100}%` }} />
              return (
                <ChartTip
                  key={i}
                  label={hit.label}
                  tip={hit.tip}
                  className="group absolute inset-y-0"
                  style={{ left: `${((i - 0.5) / (days - 1)) * 100}%`, width: `${100 / (days - 1)}%` }}
                >
                  {/* Seen only while looked at: the others stay clear of the lines. */}
                  <span aria-hidden="true" className="absolute inset-0 opacity-0 group-data-active:opacity-100 transition-opacity">
                    <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-ink/40" />
                    {dot(whole[i], 'bg-ink/60')}
                    {dot(current[i], 'bg-accent shadow-[0_0_0_3px_var(--color-bg-card)]')}
                  </span>
                </ChartTip>
              )
            })}
          </ChartHits>
        )}
      </div>
      <div aria-hidden="true" className="flex justify-between text-[10px] text-text-secondary">
        {axis.map((a, i) => (
          <span key={i}>{a}</span>
        ))}
      </div>
      <p className="flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-[3px] w-3.5 bg-accent" />
          {legend[0]}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="w-3.5 border-t-2 border-dashed border-ink/45" />
          {legend[1]}
        </span>
      </p>
    </div>
  )
}
