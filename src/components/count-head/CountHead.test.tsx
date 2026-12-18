import { render, screen } from '@testing-library/react'
import CountHead from './CountHead'

test('joins the label and localized count with a decorative mark and a spoken comma', () => {
  render(<CountHead label="Earned" count={12345} />)
  const head = screen.getByRole('heading', { level: 3 })
  expect(head).toHaveClass('text-text-secondary')
  expect(head).toHaveTextContent('Earned, 12,345')
  expect(head.querySelector('[aria-hidden="true"]')).toHaveClass('before:content-(--mark)')
  expect(head.querySelector('.sr-only')).toHaveTextContent(',')
})

test('supports a named danger heading at another level', () => {
  render(<CountHead as="h2" id="warning" label="Missable" count={2} tone="danger" />)
  const head = screen.getByRole('heading', { level: 2 })
  expect(head).toHaveAttribute('id', 'warning')
  expect(head).toHaveClass('text-danger')
  expect(screen.getByText('2')).toHaveClass('text-text-main', 'tabular-nums')
})
