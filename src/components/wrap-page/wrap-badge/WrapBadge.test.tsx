import { fireEvent, render } from '@testing-library/react'
import WrapBadge from './WrapBadge'

test('an RA badge is pixel art kept sharp; another platforms is not', () => {
  const ra = render(<WrapBadge src="https://media.retroachievements.org/Badge/1.png" source="ra" />)
  expect(ra.container.querySelector('img')).toHaveClass('[image-rendering:pixelated]')
  const steam = render(<WrapBadge src="https://img/s.png" source="steam" />)
  expect(steam.container.querySelector('img')).not.toHaveClass('[image-rendering:pixelated]')
})

test('without a picture an empty square holds its place, hidden from a screen reader', () => {
  const { container } = render(<WrapBadge src={null} source="psn" className="size-20" />)
  expect(container.querySelector('img')).toBeNull()
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  expect(container.firstElementChild).toHaveClass('size-20')
})

test('a badge that fails to load is the same square at the same size, never the broken-image icon', () => {
  const { container } = render(<WrapBadge src="https://img/broken.png" source="ra" className="size-12" />)
  fireEvent.error(container.querySelector('img')!)
  expect(container.querySelector('img')).toBeNull()
  expect(container.firstElementChild).toHaveClass('size-12', 'bg-ink/10')
})
