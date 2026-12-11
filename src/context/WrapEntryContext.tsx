'use client'

import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { useWrapEntryYear } from '@/hooks/useWrapEntryYear'
import { useWrapStatus, type WrapStatusRead } from '@/hooks/useWrapStatus'

export type WrapEntry = {
  /** The year the way in points at now, or null outside its window (with the preview off). */
  year: number | null
  /** `WRAP_PREVIEW` on the server, so the way in also shows outside the window. */
  preview: boolean
  /** The player's wrap of `year`: null until it answers, and always null with no year. */
  status: WrapStatusRead | null
  /** The read of the year is on its way (never true with no year). */
  isLoading: boolean
}

const OFF: WrapEntry = { year: null, preview: false, status: null, isLoading: false }
const Ctx = createContext<WrapEntry>(OFF)

/**
 * The way in to the wrap, read once for every reader (the top bar's seal, the home's banner, the account's link): who may
 * see it is decided here. Outside 25 December to 6 January in the browser's zone it makes no request, unless the server's
 * `WRAP_PREVIEW` is on (`preview`, a prop from the main layout, which is already dynamic). Read again on leaving the wrap's
 * own pages, so the dot and the banner's button know the story was seen.
 */
export function WrapEntryProvider({ preview, children }: { preview: boolean; children: ReactNode }) {
  const year = useWrapEntryYear(preview)
  const { status, isLoading, refetch } = useWrapStatus(year)
  const onWrap = usePathname().startsWith('/wrap/')
  const was = useRef(false)

  useEffect(() => {
    if (was.current && !onWrap && year !== null) refetch()
    was.current = onWrap
  }, [onWrap, year, refetch])

  const value = useMemo(() => ({ year, preview, status, isLoading }), [year, preview, status, isLoading])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** The way in's state; with no provider (a test, the signed-out landing) it is off. */
export function useWrapEntry(): WrapEntry {
  return useContext(Ctx)
}
