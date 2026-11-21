import { render, screen } from '@testing-library/react'
import WrapPageAct from './WrapPageAct'

test('an act is a section named by its title, with its number above it and its blocks in a grid', () => {
  render(
    <WrapPageAct n={3} name="Your pace">
      <p>block</p>
    </WrapPageAct>,
  )
  expect(screen.getByRole('region', { name: 'Your pace' })).toBeInTheDocument()
  expect(screen.getByText('Act 3')).toBeInTheDocument()
  expect(screen.getByText('block').parentElement).toHaveClass('grid', 'items-stretch')
})

test('it is visible without scripts: nothing is hidden until the browser has seen it below the screen', () => {
  render(
    <WrapPageAct n={1} name="Your year">
      <p>block</p>
    </WrapPageAct>,
  )
  expect(screen.getByText('block').parentElement?.className).not.toContain('enter-wait')
})
