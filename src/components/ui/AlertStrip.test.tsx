import { render, screen, fireEvent } from '@testing-library/react'
import AlertStrip from './AlertStrip'

test('is an alert with its lines, floating over the page', () => {
  render(<AlertStrip onClose={jest.fn()} closeLabel="Close warning"><p>First</p><p>Second</p></AlertStrip>)
  const alert = screen.getByRole('alert')
  expect(alert).toHaveTextContent('First')
  expect(alert).toHaveTextContent('Second')
  expect(alert.className).toMatch(/\bfixed\b.*\bz-\[45\]/)
})

test('its close button has the label it was given and reports the click', () => {
  const onClose = jest.fn()
  render(<AlertStrip onClose={onClose} closeLabel="Close warning"><p>Text</p></AlertStrip>)
  fireEvent.click(screen.getByRole('button', { name: 'Close warning' }))
  expect(onClose).toHaveBeenCalledTimes(1)
})
