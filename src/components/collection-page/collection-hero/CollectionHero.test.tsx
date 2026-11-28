import { render, screen } from '@testing-library/react'
import CollectionHero from './CollectionHero'
import { en } from '@/translations/en'
import type { LatestPerfect } from '@/utils/perfectGames'

const game = (id: number, source: 'ra' | 'steam' | 'psn' = 'ra', over: Partial<LatestPerfect> = {}): LatestPerfect => ({
  key: `${source}:${id}`, source, id, title: `Game ${id}`, subtitle: 'SNES', date: '2025-08-09T10:00:00Z', hardcore: source === 'ra', ...over,
})
const counts = { hc: 7, sc: 2, steam: 15, psn: 3, xbox: 0 }
const arts = ['https://x/a.png', 'https://x/b.png']

test('the title, the figures and a link to the latest game with its date and how it was finished', () => {
  render(<CollectionHero latest={[game(1), game(620, 'steam')]} arts={arts} counts={counts} total={27} thisYear={9} year={2026} />)
  expect(screen.getByRole('heading', { level: 1, name: en.collectionPage.title })).toBeInTheDocument()
  const figures = screen.getAllByRole('term').map((t) => [t.textContent, t.nextElementSibling?.textContent])
  const hero = en.collectionPage.heroFigures
  expect(figures).toEqual([[hero.total, '27'], [hero.hardcore, '7'], [hero.psn, '3'], ['In 2026', '9']])
  const badge = screen.getByRole('link', { name: /Game 1/ })
  expect(badge).toHaveTextContent(en.collectionPage.latestBadge)
  expect(badge).toHaveTextContent('Aug 9, 2025')
  expect(badge).toHaveTextContent(en.achievement.hardcore)
  expect(badge).toHaveAttribute('href', '/gameInfo/1')
  expect(screen.getAllByRole('link')).toHaveLength(1)
})

test('Xbox only appears with Xbox games, and a figure of 0 is quiet', () => {
  const { rerender } = render(<CollectionHero latest={[]} arts={[]} counts={{ ...counts, hc: 0 }} total={0} thisYear={0} year={2026} />)
  expect(screen.queryByText('Xbox')).not.toBeInTheDocument()
  expect(screen.getAllByText('0')[0].closest('dd')).toHaveClass('text-text-secondary')
  rerender(<CollectionHero latest={[]} arts={[]} counts={{ ...counts, xbox: 2 }} total={2} thisYear={0} year={2026} />)
  expect(screen.getByText('Xbox')).toBeInTheDocument()
})

test('with nothing at 100% yet it keeps its room and says what will come', () => {
  render(<CollectionHero latest={[]} arts={[]} counts={{ hc: 0, sc: 0, steam: 0, psn: 0, xbox: 0 }} total={0} thisYear={0} year={2026} />)
  expect(screen.getByText(en.cards.noCompletedGamesSub)).toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})

test('it is a hero like the other pages: the card radius, the accent wash and no way back of its own', () => {
  render(<CollectionHero latest={[]} arts={[]} counts={counts} total={0} thisYear={0} year={2026} />)
  const hero = screen.getByRole('heading', { level: 1 }).closest('section')!
  expect(hero).toHaveClass('rounded-card', 'ring-1')
  expect(hero.style.backgroundImage).toContain('--accent')
  expect(screen.queryByRole('link', { name: en.header.home })).not.toBeInTheDocument()
})

test('the hero rests on a wall of the finished games\' covers, and has none without art', () => {
  const { container, rerender } = render(<CollectionHero latest={[game(1)]} arts={arts} counts={counts} total={2} thisYear={0} year={2026} />)
  expect(container.querySelector('[aria-hidden="true"] img')).toHaveAttribute('src', 'https://x/a.png')
  rerender(<CollectionHero latest={[game(1)]} arts={[]} counts={counts} total={2} thisYear={0} year={2026} />)
  expect(container.querySelector('img')).toBeNull()
})
