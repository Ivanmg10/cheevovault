import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import type { WrapSnapshot } from '@/types/wrap'
import WrapPlatform from './WrapPlatform'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const show = (snapshot: WrapSnapshot, source: 'ra' | 'steam' | 'psn' | 'xbox') => render(<WrapPlatform view={buildWrapView(snapshot, 'UTC')} source={source} n={1} total={3} />)
const names = () => screen.getAllByRole('region').map((r) => (r.querySelector('[id]')?.textContent ?? '').replace(/ \(.*/, ''))

test('RA: the chapter, most achievements, the two modes, the most valuable and its consoles', () => {
  show(wrapSnapshot(), 'ra')
  expect(names()).toEqual(['Each platform', 'Most achievements', 'Hardcore or softcore', 'The most valuable achievement', 'Your consoles'])
  expect(screen.getByRole('heading', { name: 'Up to 121 in one game' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '90 % in hardcore' })).toBeInTheDocument()
})

test('a pair with one half missing takes the whole row: no most valuable, the modes are wide', () => {
  const s = wrapSnapshot()
  show({ ...s, ra: { ...s.ra!, mostValuable: null } }, 'ra')
  expect(screen.getByRole('region', { name: 'Hardcore or softcore' })).toHaveClass('xl:col-span-2')
  expect(screen.queryByRole('region', { name: 'The most valuable achievement' })).not.toBeInTheDocument()
})

test('RA all in hardcore says so', () => {
  const s = wrapSnapshot()
  show({ ...s, ra: { ...s.ra!, hardcore: 1613, softcore: 0 } }, 'ra')
  expect(screen.getByRole('heading', { name: 'All in hardcore' })).toBeInTheDocument()
})

test('Steam: most played by hours and its rarity; with fewer than three games with hours there is no "most played"', () => {
  const s = wrapSnapshot()
  const { unmount } = show(s, 'steam')
  expect(screen.getByRole('region', { name: 'Most played' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Rarity' })).toBeInTheDocument()
  unmount()
  show({ ...s, games: s.games.map((g) => (g.source === 'steam' ? { ...g, minutes: g.id === 301 ? 600 : null } : g)) }, 'steam')
  expect(screen.queryByRole('region', { name: 'Most played' })).not.toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Rarity' })).toBeInTheDocument()
})

test('PlayStation: most played, by grade and PS4 or PS5, the bigger console named', () => {
  show(wrapSnapshot(), 'psn')
  expect(screen.getByRole('region', { name: 'Most played' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '379 trophies this year' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'More on PS4' })).toBeInTheDocument()
  expect(screen.getByText('Platinum')).toBeInTheDocument()
})

test('a platform with nothing in the snapshot draws nothing, and Xbox only when it is there', () => {
  const s = wrapSnapshot()
  const { container, unmount } = show({ ...s, steam: undefined }, 'steam')
  expect(container).toBeEmptyDOMElement()
  unmount()
  const none = show(s, 'xbox')
  expect(none.container).toBeEmptyDOMElement()
  none.unmount()
  show({ ...s, xbox: { unlocks: 40, games: 3 } }, 'xbox')
  expect(screen.getByText('Your Xbox year')).toBeInTheDocument()
})
