import type { KeyboardEvent } from 'react'
import type { useMockPersona } from '@/hooks/useMockPersona'
import Kicker from '@/components/ui/Kicker'
import { MENU_SURFACE, menuItemClass } from '@/components/ui/menu'
import { MARK } from '@/components/ui/shape'
import { personaName, personaStyle } from '../personaStyle'

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const rows = Array.from(event.currentTarget.querySelectorAll('button'))
  const index = rows.indexOf(document.activeElement as HTMLButtonElement)
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: rows.length - 1 }
  if (!Object.hasOwn(next, event.key)) return
  event.preventDefault()
  rows[(next[event.key as keyof typeof next] + rows.length) % rows.length]?.focus()
}

export default function MockPillMenu({ personas, current, choose, busy, error }: ReturnType<typeof useMockPersona>) {
  return (
    <div className={`absolute bottom-full right-0 mb-3 flex max-h-[calc(100dvh-5rem)] w-[min(300px,100vw-2rem)] flex-col ${MENU_SURFACE}`}>
      <Kicker className="px-3 py-2" size="md">View as</Kicker>
      {error && <p role="alert" className="px-3 pb-2 text-sm text-danger">Could not switch persona.</p>}
      <div role="menu" aria-label="View as" onKeyDown={moveFocus} className="overflow-y-auto overscroll-contain">
        {personas.map(({ username, label, color }) => {
          const selected = current.username === username
          const style = personaStyle(color)
          return (
            <button
              key={username}
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              disabled={busy}
              onClick={() => choose(username)}
              className={menuItemClass(false, selected ? style.tint : '')}
            >
              <span aria-hidden="true" className={`w-2.5 shrink-0 ${selected ? `${MARK} font-bold ${style.text}` : ''}`} />
              <span className={`size-2 shrink-0 rounded-full bg-current ${style.text}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-text-main">{personaName(username)}</span>
                <span className="block whitespace-normal text-xs">{label}</span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="px-3 py-2 text-xs text-text-secondary shadow-hairline-t">Fake data · nothing leaves this computer</p>
    </div>
  )
}
