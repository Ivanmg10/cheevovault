import { fireEvent, render, screen } from '@testing-library/react'
import CollectionHeroBackdrop from './CollectionHeroBackdrop'

test('the picture is hidden until it has loaded, then fades in', () => {
  render(<CollectionHeroBackdrop src="https://img/a.png" />)
  const img = screen.getByTestId('hero-backdrop').querySelector('img')!
  expect(img).toHaveClass('opacity-0')
  fireEvent.load(img)
  expect(img).toHaveClass('opacity-100')
})

test('without a picture there is only the veil, and it is hidden from assistive tech', () => {
  render(<CollectionHeroBackdrop src={null} />)
  const ground = screen.getByTestId('hero-backdrop')
  expect(ground.querySelector('img')).toBeNull()
  expect(ground).toHaveAttribute('aria-hidden', 'true')
})
