import { render, screen, fireEvent } from '@testing-library/react'
import MainPageBestPeriodRow from './MainPageBestPeriodRow'

function row(over: Record<string, unknown> = {}) {
  return (
    <MainPageBestPeriodRow
      label="Best day"
      when="10 Jan"
      value="120"
      record={120}
      recent={[0, 120, 40]}
      aria="Best day: 120 Vault Points, 10 Jan"
      onClick={jest.fn()}
      {...over}
    />
  )
}

test('shows the period, when it was and its record, named whole, and reports clicks', () => {
  const onClick = jest.fn()
  render(row({ onClick }))
  const button = screen.getByRole('button', { name: 'Best day: 120 Vault Points, 10 Jan' })
  expect(button).toHaveTextContent('Best day')
  expect(button).toHaveTextContent('10 Jan')
  expect(screen.getByText('120')).toBeInTheDocument()
  fireEvent.click(button)
  expect(onClick).toHaveBeenCalled()
})

test('with hit, each bar says its own period and opens it, apart from the record', () => {
  const onClick = jest.fn()
  const open = jest.fn()
  render(row({ onClick, hit: (i: number) => ({ label: `Day ${i}`, tip: <p>{`tip ${i}`}</p>, onClick: i === 1 ? () => open(i) : undefined }) }))
  expect(screen.getByRole('group', { name: 'Best day' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Day 1' }))
  expect(open).toHaveBeenCalledWith(1)
  expect(onClick).not.toHaveBeenCalled()
  expect(screen.getByRole('img', { name: 'Day 0' })).toBeInTheDocument()
})

test('draws one bar per recent period', () => {
  const { container } = render(row())
  expect(container.querySelectorAll('.enter-grow-y')).toHaveLength(3)
})

test('without onClick it is only shown: no button', () => {
  render(row({ onClick: undefined }))
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Best day: 120 Vault Points, 10 Jan' })).toBeInTheDocument()
})

test('busy puts a spinner beside the figure and marks the button busy', () => {
  const { container } = render(row({ busy: true }))
  expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true')
  expect(container.querySelector('.animate-spin')).not.toBeNull()
})
