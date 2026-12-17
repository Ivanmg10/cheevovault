import { render, screen } from '@testing-library/react'
import GameHero from './GameHero'
import GameHeroChip from './game-hero-chip/GameHeroChip'
import GameHeroProgress from './game-hero-progress/GameHeroProgress'
import GameHeroMedia from './game-hero-media/GameHeroMedia'

const base = {
  cover: { sources: ['https://img/cover.jpg'], alt: 'Ultimate Spider-Man' },
  title: 'Ultimate Spider-Man',
  facts: [
    { label: 'Released', value: '22 Sep 2005' },
    { label: 'Developer', value: null },
  ],
  tiles: [{ label: 'Achievements', value: 5, of: 39 }],
}

test('the title is the page heading, in the display face', () => {
  render(<GameHero {...base} />)
  expect(screen.getByRole('heading', { level: 1, name: 'Ultimate Spider-Man' })).toHaveClass('font-display')
})

test('the title is sized by its length against its column, capped at the old size', () => {
  const { container } = render(<GameHero {...base} />)
  const h1 = screen.getByRole('heading', { level: 1 })
  expect(h1.style.getPropertyValue('--title-chars')).toBe('19')
  expect(h1.parentElement).toHaveClass('@container')
  expect(container.querySelector('h1')?.className).toContain('var(--title-max)')
})

test('facts: a missing value says so instead of a dash', () => {
  const { container } = render(<GameHero {...base} />)
  const dds = container.querySelectorAll('dl')[0].querySelectorAll('dd')
  expect(dds[0]).toHaveTextContent('22 Sep 2005')
  expect(dds[1]).toHaveTextContent('No data')
  expect(dds[1]).toHaveClass('text-text-secondary')
})

test('a tile shows the part and the whole; reached, it turns to success', () => {
  const { rerender } = render(<GameHero {...base} />)
  expect(screen.getByText('Achievements').nextElementSibling).toHaveTextContent('5 / 39')
  rerender(<GameHero {...base} tiles={[{ label: 'Achievements', value: 39, of: 39, done: true }]} />)
  expect(screen.getByText('Achievements').nextElementSibling).toHaveClass('text-success')
})

test('the toggles sit after a rule, beside the actions', () => {
  render(<GameHero {...base} actions={<button>Ask an AI</button>} toggles={<button aria-label="Pin" />} />)
  expect(screen.getByRole('button', { name: 'Ask an AI' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Pin' }).previousElementSibling).toHaveAttribute('aria-hidden', 'true')
})

test('no tiles and no media: no right column', () => {
  const { container } = render(<GameHero {...base} tiles={[]} />)
  expect(container.querySelector('section')!.children).toHaveLength(2)
})

test('a chip takes its tone and stands upright, as every tag does', () => {
  render(<GameHeroChip tone="danger">2 missable</GameHeroChip>)
  const chip = screen.getByText('2 missable')
  expect(chip).toHaveClass('text-danger')
  expect(chip.className).not.toContain('skew')
})

test('a chip with href is a link to that place on the page', () => {
  render(<GameHeroChip tone="danger" href="#missables">2 missable</GameHeroChip>)
  expect(screen.getByRole('link', { name: '2 missable' })).toHaveAttribute('href', '#missables')
})

test('the progress: the bar, the share and the count', () => {
  render(<GameHeroProgress pct={12.8} softPct={20} label="Game" left="12.8 % in hardcore" right="5 of 39" />)
  expect(screen.getByRole('progressbar', { name: 'Game' })).toHaveAttribute('aria-valuenow', '20')
  expect(screen.getByText('12.8 % in hardcore')).toBeInTheDocument()
  expect(screen.getByText('5 of 39')).toBeInTheDocument()
})

test('media: two pictures at most, with captions; one with a full version links to it', () => {
  render(
    <GameHeroMedia
      shots={[
        { src: 'a.png', alt: 'Title screen', caption: 'Title screen' },
        null,
        { src: 'b.png', alt: 'In game', caption: 'In game', full: 'b-full.png' },
        { src: 'c.png', alt: 'Third', caption: 'Third' },
      ]}
    />,
  )
  expect(screen.getByText('Title screen')).toBeInTheDocument()
  expect(screen.getByText('In game').closest('figure')!.querySelector('a')).toHaveAttribute('href', 'b-full.png')
  expect(screen.queryByText('Third')).not.toBeInTheDocument()
})

test('media: two pictures side by side, half each, on every screen; one alone takes the row (the owner, 2026-11-22)', () => {
  const { unmount } = render(<GameHeroMedia shots={[{ src: 'a.png', alt: 'A', caption: 'A' }, { src: 'b.png', alt: 'B', caption: 'B' }]} />)
  for (const name of ['A', 'B']) expect(screen.getByText(name).closest('figure')!.className).not.toContain('col-span-2')
  unmount()
  render(<GameHeroMedia shots={[{ src: 'a.png', alt: 'A', caption: 'A' }]} />)
  expect(screen.getByText('A').closest('figure')).toHaveClass('col-span-2')
})

test('media: a screenshot that would only say its number has no caption, only its name for a screen reader', () => {
  const { container } = render(<GameHeroMedia shots={[{ src: 'a.png', alt: 'Screenshot 1' }]} />)
  expect(container.querySelector('figcaption')).toBeNull()
  expect(screen.getByAltText('Screenshot 1')).toBeInTheDocument()
})

test('media: each screenshot has a single image, including when linked', () => {
  render(<GameHeroMedia shots={[{ src: 'a.png', alt: 'A' }, { src: 'b.png', alt: 'B', full: 'full.png' }]} />)
  const figures = screen.getAllByRole('figure')
  expect(figures).toHaveLength(2)
  for (const figure of figures) expect(figure.querySelectorAll('img')).toHaveLength(1)
})

test('media: the frame follows the natural image size up to the column width', () => {
  render(<GameHeroMedia shots={[{ src: 'a.png', alt: 'A' }]} />)
  const image = screen.getByAltText('A')
  expect(image).toHaveClass('w-auto', 'h-auto', 'max-w-full')
  expect(image.parentElement).toHaveClass('inline-block', 'max-w-full')
  expect(image.parentElement!.className).not.toMatch(/aspect-|(?:^|\s)[wh]-full\b/)
})

test('media: the figure centres the screenshot and its caption', () => {
  render(<GameHeroMedia shots={[{ src: 'a.png', alt: 'A', caption: 'Title screen' }]} />)
  const figure = screen.getByRole('figure')
  expect(figure).toHaveClass('items-center', 'text-center')
  expect(figure).toContainElement(screen.getByAltText('A'))
  expect(figure).toContainElement(screen.getByText('Title screen'))
})

test('media: nothing to show draws nothing', () => {
  const { container } = render(<GameHeroMedia shots={[null]} />)
  expect(container).toBeEmptyDOMElement()
})
