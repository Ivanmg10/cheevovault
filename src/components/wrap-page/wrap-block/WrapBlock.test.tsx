import { render, screen } from '@testing-library/react'
import WrapBlock from './WrapBlock'
import { WrapStoryContext } from './WrapStoryContext'

test('a block is a region named by its kicker, with its title in the display italic', () => {
  render(<WrapBlock kicker="Your best day" title="60 achievements">content</WrapBlock>)
  expect(screen.getByRole('region', { name: 'Your best day' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 3, name: '60 achievements' })).toHaveClass('font-display', 'italic')
  expect(screen.getByText('content')).toBeInTheDocument()
})

test('a platform\'s block puts its chip first, joined to the kicker by the mark, and still names the region by the kicker', () => {
  render(<WrapBlock kicker="Rarity" source="steam">x</WrapBlock>)
  expect(screen.getByRole('region', { name: 'Rarity' })).toHaveTextContent('Steam')
  expect(screen.getByText('Rarity').closest('p')).toHaveTextContent('Steam, Rarity')
})

test('wide takes both columns of the grid; a narrow block does not, so two can share a row', () => {
  const { rerender } = render(<WrapBlock kicker="A">x</WrapBlock>)
  expect(screen.getByRole('region')).toHaveClass('xl:col-span-2')
  rerender(<WrapBlock kicker="A" wide={false}>x</WrapBlock>)
  expect(screen.getByRole('region')).not.toHaveClass('xl:col-span-2')
})

test('a big title is the number that is the block\'s point', () => {
  render(<WrapBlock kicker="A" size="big" title="12">x</WrapBlock>)
  expect(screen.getByRole('heading', { level: 3 })).toHaveClass('text-[clamp(4.5rem,11vw,10rem)]')
})

test('in the story a block is shown alone on the stage: no card, no column to take', () => {
  render(
    <WrapStoryContext.Provider value>
      <WrapBlock kicker="A">x</WrapBlock>
    </WrapStoryContext.Provider>,
  )
  const section = screen.getByRole('region')
  expect(section).not.toHaveClass('p-5')
  expect(section).not.toHaveClass('xl:col-span-2')
  expect(screen.getByText('x')).toBeInTheDocument()
})
