'use client'

import { useEffect, useRef, useState } from 'react'
import { IconChevronUp } from '@tabler/icons-react'
import { useClickAway } from '@/hooks/useClickAway'
import { useMockPersona } from '@/hooks/useMockPersona'
import Button from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import { MARK } from '@/components/ui/shape'
import { personaName, personaStyle } from './personaStyle'
import MockPillMenu from './mock-pill-menu/MockPillMenu'

const PREFIX = '[mock] '

type Props = { location?: Pick<Location, 'hostname' | 'href' | 'replace'> }

export default function MockPill({ location = window.location }: Props) {
  const redirect = location.hostname === 'localhost'
  useEffect(() => {
    if (!redirect) return
    const url = new URL(location.href)
    url.hostname = '127.0.0.1'
    location.replace(url.href)
  }, [location, redirect])

  // Keep the app's localhost session untouched while navigation is pending.
  return redirect ? null : <PersonaPill />
}

function PersonaPill() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const state = useMockPersona()
  useClickAway(root, open, () => {
    if (root.current?.contains(document.activeElement)) root.current.querySelector('button')?.focus()
    setOpen(false)
  })

  useEffect(() => {
    function prefix() {
      if (!document.title.startsWith(PREFIX)) document.title = PREFIX + document.title
    }
    prefix()
    const observer = new MutationObserver(prefix)
    // Next can replace the title element itself on navigation.
    observer.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => {
      observer.disconnect()
      if (document.title.startsWith(PREFIX)) document.title = document.title.slice(PREFIX.length)
    }
  }, [])

  const name = personaName(state.current.username)
  const color = personaStyle(state.current.color)

  return (
    <div ref={root} className="fixed bottom-4 right-4 z-[49]">
      <Button
        variant="quiet"
        aria-label={`Mock mode, viewing as ${name}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(!open)}
        className="group h-9! p-0! cursor-pointer"
      >
        <span className={`flex items-center rounded-full bg-bg-header/95 shadow-lg ring-1 outline-4 ${color.ring} ${color.text}`}>
          <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-[240ms] ease-out group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr] motion-reduce:transition-none">
            <span className="overflow-hidden">
              <span className="flex items-center gap-2 pl-4">
                Mock
                <span aria-hidden="true" className={MARK} />
                <span className="max-w-[40vw] truncate text-text-main">{name}</span>
                <IconChevronUp aria-hidden="true" className="size-4 text-text-secondary" />
              </span>
            </span>
          </span>
          <span className="grid size-9 place-items-center">
            {state.busy ? <Spinner size="sm" /> : <span className="size-2.5 rounded-full bg-current" />}
          </span>
        </span>
      </Button>
      {open && <MockPillMenu {...state} />}
    </div>
  )
}
