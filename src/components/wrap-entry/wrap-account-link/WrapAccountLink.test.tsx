import { render, screen } from '@testing-library/react'
import WrapAccountLink from './WrapAccountLink'
import { useWrapAccountLink } from '@/hooks/useWrapAccountLink'

jest.mock('@/hooks/useWrapAccountLink', () => ({ useWrapAccountLink: jest.fn() }))

test('links to the latest ready wrap, as "Your {year}"', () => {
  ;(useWrapAccountLink as jest.Mock).mockReturnValue(2026)
  render(<WrapAccountLink />)
  expect(screen.getByRole('link', { name: 'Your 2026' })).toHaveAttribute('href', '/wrap/2026')
})

test('is nothing until there is a ready wrap', () => {
  ;(useWrapAccountLink as jest.Mock).mockReturnValue(null)
  const { container } = render(<WrapAccountLink />)
  expect(container).toBeEmptyDOMElement()
})
