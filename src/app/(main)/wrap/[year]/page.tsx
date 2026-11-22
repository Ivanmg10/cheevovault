import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import WrapPage from '@/components/wrap-page/WrapPage'
import { wrapYear } from '@/utils/wrap'

// Private to its player: nothing for a search engine, and the proxy already needs a session.
export const metadata: Metadata = { title: 'Year in review', robots: { index: false, follow: false } }

/** `/wrap/2026`: the player's own wrap of a year. A year with no colour pair has no wrap. */
export default async function Wrap({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year)
  if (!Number.isInteger(year) || !wrapYear(year)) notFound()
  return <WrapPage year={year} />
}
