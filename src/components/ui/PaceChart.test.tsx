import { render, screen } from '@testing-library/react'
import PaceChart from './PaceChart'

function draw(current: number[]) {
  return render(<PaceChart current={current} whole={[1, 2, 4, 4]} length={4} todayLabel="Today: 3" endLabel="Last: 4" axis={['1', '4']} legend={['This', 'Last, whole']} />)
}

test('two lines, the whole one dashed, an area under the current one, and the labels and legend', () => {
  const { container } = draw([1, 3])
  const [whole, current] = container.querySelectorAll('polyline')
  expect(whole).toHaveAttribute('stroke-dasharray', '5 5')
  expect(current.getAttribute('points')!.split(' ')).toHaveLength(2)
  expect(container.querySelector('polygon')).not.toBeNull()
  for (const text of ['Today: 3', 'Last: 4', 'This', 'Last, whole', '1', '4']) expect(screen.getByText(text)).toBeInTheDocument()
})

test('the today label turns to the left near the end, so it stays inside', () => {
  draw([1, 2, 3, 4])
  expect(screen.getByText('Today: 3').className).toContain('-translate-x-full')
})

test('with nothing yet this month there is no dot to label', () => {
  draw([])
  expect(screen.queryByText('Today: 3')).not.toBeInTheDocument()
})
