import { render } from '@testing-library/react'
import MissableCorner from './MissableCorner'

test('the danger corner and its icon are decorative', () => {
  const { container } = render(<MissableCorner />)
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  expect(container.firstElementChild).toHaveClass('bg-danger', 'bottom-0', 'right-0')
  expect(container.querySelector('svg')).toBeInTheDocument()
})
