import { fireEvent, render, screen } from '@testing-library/react'
import RangeSlider from './RangeSlider'

function draw(value: [number, number] = [20, 60]) {
  const onChange = jest.fn()
  const view = render(<RangeSlider value={value} onChange={onChange} labels={['From', 'To']} valueText={(v) => `${v} h`} marks={[0.1, 0.5]} />)
  return { onChange, ...view }
}

test('two sliders, each named and read out in words', () => {
  draw()
  const from = screen.getByRole('slider', { name: 'From' })
  const to = screen.getByRole('slider', { name: 'To' })
  expect(from).toHaveValue('20')
  expect(from).toHaveAttribute('aria-valuetext', '20 h')
  expect(to).toHaveValue('60')
  expect(to).toHaveAttribute('aria-valuetext', '60 h')
})

test('moving a thumb gives the new pair, and the thumbs never cross or touch', () => {
  const { onChange } = draw()
  fireEvent.change(screen.getByRole('slider', { name: 'From' }), { target: { value: '30' } })
  expect(onChange).toHaveBeenLastCalledWith([30, 60])
  fireEvent.change(screen.getByRole('slider', { name: 'From' }), { target: { value: '90' } })
  expect(onChange).toHaveBeenLastCalledWith([55, 60])
  fireEvent.change(screen.getByRole('slider', { name: 'To' }), { target: { value: '10' } })
  expect(onChange).toHaveBeenLastCalledWith([20, 25])
})

test('the marks are faint ticks, hidden from a screen reader', () => {
  const { container } = draw()
  expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4)
})
