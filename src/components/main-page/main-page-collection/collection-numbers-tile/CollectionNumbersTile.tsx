import type { ReactNode } from 'react'
import { TabMark } from '@/components/ui/Tabs'

type Props = {
  label: string
  logo: ReactNode
  value: number
  valueClass: string
  caption: string
  children: ReactNode
  pressed?: boolean
  onToggle?: () => void
}

export default function CollectionNumbersTile({ label, logo, value, valueClass, caption, children, pressed = false, onToggle }: Props) {
  const active = onToggle && pressed
  const surface = active ? 'relative ring-2 ring-accent bg-accent/5' : onToggle ? 'relative bg-bg-main hover:ring-1 hover:ring-ink/18' : 'bg-bg-main'

  return (
    <section aria-label={label} className={`flex flex-col gap-2 rounded-box ${surface} p-3 min-w-0`}>
      <span className={`flex items-center gap-2 text-xs ${active ? 'text-text-main' : 'text-text-secondary'}`}>
        {active && <TabMark on />}
        {logo} {label}
      </span>
      <p className="flex items-baseline gap-2 min-w-0">
        <span className={`text-2xl font-bold tabular-nums leading-none ${valueClass}`}>{value}</span>
        <span className="text-xs text-text-secondary truncate">{caption}</span>
      </p>
      {children}
      {onToggle && (
        <button type="button" aria-pressed={pressed} aria-label={label} onClick={onToggle} className="absolute inset-0 rounded-box focus-ring cursor-pointer" />
      )}
    </section>
  )
}
