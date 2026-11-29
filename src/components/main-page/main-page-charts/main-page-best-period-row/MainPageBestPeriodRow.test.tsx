import { render, screen, fireEvent } from '@testing-library/react'
import MainPageBestPeriodRow from './MainPageBestPeriodRow'

function row(over: Record<string, unknown> = {}) {
  return (
    <MainPageBestPeriodRow
      label="Best day"
      tone="purple"
      icon={<svg data-testid="icon" />}
      value="120"
      unit="pts"
      when="3 achievements · 2024-01-10"
      onClick={jest.fn()}
      {...over}
    />
  )
}

test('shows the period, when it was and its total, and reports clicks', () => {
  const onClick = jest.fn()
  render(row({ onClick }))
  const button = screen.getByRole('button')
  expect(button).toHaveTextContent('Best day')
  expect(button).toHaveTextContent('3 achievements · 2024-01-10')
  expect(button).toHaveTextContent('120')
  expect(button).toHaveTextContent('pts')
  fireEvent.click(button)
  expect(onClick).toHaveBeenCalled()
})

test('without onClick it is only shown: no button, no hover', () => {
  render(row({ onClick: undefined }))
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByText('Best day').closest('div')?.className).not.toMatch(/hover:/)
  expect(screen.getByText('120')).toBeInTheDocument()
})

test('busy puts a spinner where the unit is and marks the button busy', () => {
  const { container } = render(row({ busy: true }))
  expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true')
  expect(screen.queryByText('pts')).not.toBeInTheDocument()
  expect(container.querySelector('.animate-spin')).not.toBeNull()
})
