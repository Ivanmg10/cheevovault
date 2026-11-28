import { render, screen, within } from '@testing-library/react'
import CollectionHero from './CollectionHero'
import { en } from '@/translations/en'
import type { LatestPerfect } from '@/utils/perfectGames'

const mockTint = jest.fn<string | null, []>(() => null)
jest.mock('@/hooks/useCoverTint', () => ({ useCoverTint: () => mockTint() }))
jest.mock('@/components/game-cover/GameCover', () => ({
  __esModule: true,
  default: ({ id, className }: { id: number; className?: string }) => <span data-testid={`cover-${id}`} className={className} />,
}))

const game = (id: number, source: 'ra' | 'steam' | 'psn' = 'ra', over: Partial<LatestPerfect> = {}): LatestPerfect => ({
  key: `${source}:${id}`, source, id, title: `Game ${id}`, subtitle: 'SNES', date: '2025-08-09T10:00:00Z', hardcore: source === 'ra', ...over,
})
const counts = { hc: 7, sc: 2, steam: 15, psn: 3, xbox: 0 }

test('the title, the figures and the latest game with its cover, date and how it was finished', () => {
  render(<CollectionHero latest={[game(1), game(620, 'steam'), game(3)]} counts={counts} total={27} thisYear={9} year={2026} />)
  expect(screen.getByRole('heading', { level: 1, name: en.collectionPage.title })).toBeInTheDocument()
  const figures = screen.getAllByRole('term').map((t) => [t.textContent, t.nextElementSibling?.textContent])
  const hero = en.collectionPage.heroFigures
  expect(figures).toEqual([[hero.total, '27'], [hero.hardcore, '7'], [hero.psn, '3'], ['In 2026', '9']])
  const badge = screen.getAllByRole('link', { name: /Game 1/ }).find((l) => l.textContent?.includes(en.collectionPage.latestBadge))!
  expect(badge).toHaveTextContent('Game 1')
  expect(badge).toHaveTextContent('Aug 9, 2025')
  expect(badge).toHaveTextContent(en.achievement.hardcore)
  expect(badge).toHaveAttribute('href', '/gameInfo/1')
})

test('the strip shows each of the latest games as a link named with its date', () => {
  render(<CollectionHero latest={[game(1), game(620, 'steam')]} counts={counts} total={2} thisYear={0} year={2026} />)
  const strip = screen.getAllByRole('list')[0]
  expect(within(strip).getAllByRole('link')).toHaveLength(2)
  expect(within(strip).getByRole('link', { name: 'Game 620, Aug 9, 2025' })).toHaveAttribute('href', '/steamGame/620')
})

test('the picture is never cropped: the cover is the library one, sized by height', () => {
  render(<CollectionHero latest={[game(1)]} counts={counts} total={1} thisYear={1} year={2026} />)
  const big = screen.getAllByTestId('cover-1').find((c) => c.className.includes('h-full'))!
  expect(big.className).not.toMatch(/object-cover|w-full/)
  expect(big.parentElement?.className).toMatch(/mask-image/)
})

test('Xbox only appears with Xbox games, and a figure of 0 is quiet', () => {
  const { rerender } = render(<CollectionHero latest={[]} counts={{ ...counts, hc: 0 }} total={0} thisYear={0} year={2026} />)
  expect(screen.queryByText('Xbox')).not.toBeInTheDocument()
  expect(screen.getAllByText('0')[0].closest('dd')).toHaveClass('text-text-secondary')
  rerender(<CollectionHero latest={[]} counts={{ ...counts, xbox: 2 }} total={2} thisYear={0} year={2026} />)
  expect(screen.getByText('Xbox')).toBeInTheDocument()
})

test('with nothing at 100% yet it keeps its room and says what will come', () => {
  render(<CollectionHero latest={[]} counts={{ hc: 0, sc: 0, steam: 0, psn: 0, xbox: 0 }} total={0} thisYear={0} year={2026} />)
  expect(screen.getByText(en.cards.noCompletedGamesSub)).toBeInTheDocument()
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
})

test('it is a hero like the other pages: the card radius, the accent wash (until a cover gives its colour) and no way back of its own', () => {
  render(<CollectionHero latest={[]} counts={counts} total={0} thisYear={0} year={2026} />)
  const hero = screen.getByRole('heading', { level: 1 }).closest('section')!
  expect(hero).toHaveClass('rounded-card', 'ring-1')
  expect(hero.style.backgroundImage).toContain('--accent')
  expect(screen.queryByRole('link', { name: en.header.home })).not.toBeInTheDocument()
})

test('the hero takes the colour of the latest cover, the accent when the cover has none, and nothing while it is read', () => {
  const hero = () => <CollectionHero latest={[game(1)]} counts={counts} total={1} thisYear={0} year={2026} />
  mockTint.mockReturnValue(null)
  const { rerender } = render(hero())
  expect(screen.getByTestId('cover-wash')).toHaveClass('opacity-0')
  mockTint.mockReturnValue('200 40 40')
  rerender(hero())
  expect(screen.getByTestId('cover-wash')).toHaveClass('opacity-100')
  expect(screen.getByTestId('cover-wash').style.backgroundImage).toContain('200 40 40')
  mockTint.mockReturnValue('148 163 184')
  rerender(hero())
  expect(screen.getByTestId('cover-wash').style.backgroundImage).toContain('var(--accent)')
})

test('with nothing at 100 % yet the hero keeps the accent wash and has no cover wash', () => {
  render(<CollectionHero latest={[]} counts={counts} total={0} thisYear={0} year={2026} />)
  expect(screen.queryByTestId('cover-wash')).not.toBeInTheDocument()
})
