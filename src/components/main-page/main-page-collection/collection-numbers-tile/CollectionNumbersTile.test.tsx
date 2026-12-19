import { fireEvent, render, screen } from '@testing-library/react'
import CollectionNumbersTile from './CollectionNumbersTile'

const props = { label: 'Steam', logo: null, value: 3, valueClass: 'text-steam', caption: 'Perfect', children: 'Distribution' }

test('a static tile has no button or selection mark', () => {
  render(<CollectionNumbersTile {...props} />)
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByRole('region').querySelector('[aria-hidden]')).toBeNull()
})

test('the whole tile toggles and only a pressed tile shows the mark', () => {
  const onToggle = jest.fn()
  const { rerender } = render(<CollectionNumbersTile {...props} onToggle={onToggle} pressed={false} />)
  fireEvent.click(screen.getByRole('button', { name: 'Steam', pressed: false }))
  expect(onToggle).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('region').querySelector('[aria-hidden]')).toBeNull()
  rerender(<CollectionNumbersTile {...props} onToggle={onToggle} pressed />)
  expect(screen.getByRole('button', { name: 'Steam', pressed: true })).toBeInTheDocument()
  expect(screen.getByRole('region').querySelector('[aria-hidden="true"]')).toBeInTheDocument()
})
