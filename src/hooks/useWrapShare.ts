'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { fill } from '@/utils/wrapText'
import { shareFileName, shareImageUrl, startingPicks, togglePick, type SharePick } from '@/utils/wrapShare'

/** How long the picks rest before the preview asks for a new image: ticking three boxes is one request. */
export const PREVIEW_DELAY_MS = 350

export type ShareError = 'download' | 'share'
type Preview = { url: string; state: 'ready' | 'error' }

/** The image as a file: the route answers a PNG or a code, and a code is a failure here (the dialog says it, inline). */
async function fetchImage(url: string, year: number): Promise<File> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`share image ${res.status}`)
  return new File([await res.blob()], shareFileName(year), { type: 'image/png' })
}

/** Whether this browser can hand a PNG to the system's share sheet (the Web Share API with files). */
function canShareFiles(): boolean {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'a.png', { type: 'image/png' })] })
  } catch {
    return false
  }
}

/**
 * The share dialog's state: which picks are ticked, the image's address (for the preview, a moment after the last change, and for
 * the download, at once), and the two ways out, saving the file and the system's share sheet. The browser's zone and the language
 * go in the address, so the days are the player's own and the image speaks their language.
 */
export function useWrapShare(year: number, available: readonly SharePick[]) {
  const { T, lang } = useLanguage()
  const [picks, setPicks] = useState<SharePick[]>(() => startingPicks(available))
  const [rested, setRested] = useState<SharePick[]>(picks)
  const [attempt, setAttempt] = useState(0)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState<ShareError | null>(null)
  const [error, setError] = useState<ShareError | null>(null)
  const zone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, [])
  const canShare = useMemo(() => canShareFiles(), [])

  useEffect(() => {
    const timer = setTimeout(() => setRested(picks), PREVIEW_DELAY_MS)
    return () => clearTimeout(timer)
  }, [picks])

  const url = shareImageUrl(year, picks, zone, lang)
  // A retry changes the address so the browser asks again instead of reusing its failed answer.
  const previewUrl = `${shareImageUrl(year, rested, zone, lang)}${attempt ? `&retry=${attempt}` : ''}`
  const previewState: Preview['state'] | 'loading' = preview?.url === previewUrl ? preview.state : 'loading'

  const toggle = useCallback((pick: SharePick, on: boolean) => setPicks((current) => togglePick(current, pick, on)), [])

  const run = useCallback(async (way: ShareError, work: () => Promise<void>) => {
    setBusy(way)
    setError(null)
    try {
      await work()
    } catch (err) {
      // Closing the system's sheet is not a failure.
      if (!(err instanceof DOMException && err.name === 'AbortError')) setError(way)
    } finally {
      setBusy(null)
    }
  }, [])

  const download = useCallback(
    () =>
      run('download', async () => {
        const file = await fetchImage(url, year)
        const href = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = href
        link.download = file.name
        link.click()
        URL.revokeObjectURL(href)
      }),
    [run, url, year],
  )

  const share = useCallback(
    () => run('share', async () => navigator.share({ files: [await fetchImage(url, year)], title: fill(T.wrap.share.image.kicker, { year }) })),
    [run, url, year, T],
  )

  return {
    picks,
    toggle,
    previewUrl,
    previewState,
    onPreviewLoad: () => setPreview({ url: previewUrl, state: 'ready' }),
    onPreviewError: () => setPreview({ url: previewUrl, state: 'error' }),
    retryPreview: () => setAttempt((n) => n + 1),
    download,
    share,
    canShare,
    busy,
    error,
  }
}
