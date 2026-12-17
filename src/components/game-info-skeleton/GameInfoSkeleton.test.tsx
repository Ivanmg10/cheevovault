import { render, screen } from '@testing-library/react'
import GameInfoSkeleton from './GameInfoSkeleton'
import GameInfoSkeletonTable from './game-info-skeleton-table/GameInfoSkeletonTable'
import { en } from '@/translations/en'
import { MEDIA_GRID } from '@/components/game-hero/game-hero-media/GameHeroMedia'

test('announces loading once and hides the shapes', () => {
  const { container } = render(<GameInfoSkeleton />)
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
  expect(screen.getByRole('status')).toHaveTextContent(en.loadingPage.game)
  expect(container.querySelector('[role="status"] > [aria-hidden="true"]')).toBeInTheDocument()
})

test('does not cover the screen: it sits where the page will be', () => {
  const { container } = render(<GameInfoSkeleton />)
  expect(container.querySelector('.fixed')).toBeNull()
})

test('the table skeleton draws the rows it is asked for', () => {
  const { container } = render(<GameInfoSkeletonTable rows={3} />)
  // The card holds the tabs' line, then one shape per row.
  expect(container.firstElementChild!.firstElementChild!.children).toHaveLength(4)
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
})

test('the hero grid reserves two side-by-side 320:224 screenshots', () => {
  const { container } = render(<GameInfoSkeleton />)
  const column = container.querySelector('section')!.children[2]
  expect(column).toHaveClass('lg:self-stretch')
  const grid = column.lastElementChild!
  expect(grid.className).toBe(MEDIA_GRID)
  expect(grid.children).toHaveLength(2)
  for (const box of Array.from(grid.children)) {
    expect(box).toHaveClass('w-full', 'aspect-[320/224]')
    expect(box.className).not.toContain('col-span-2')
  }
})

test("the cover holds the platform's shape: a 2:3 portrait unless told otherwise (#203)", () => {
  const cover = (c: HTMLElement) => c.querySelector('section')!.children[0] as HTMLElement
  expect(Number(cover(render(<GameInfoSkeleton />).container).style.aspectRatio)).toBeCloseTo(2 / 3)
  expect(cover(render(<GameInfoSkeleton ratio={0.75} />).container).style.aspectRatio).toBe('0.75')
})
