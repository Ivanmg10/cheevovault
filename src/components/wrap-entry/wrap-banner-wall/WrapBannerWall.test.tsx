import { render } from '@testing-library/react'
import WrapBannerWall, { wallTiles } from './WrapBannerWall'

test('deals the covers in turn into the wall, again when there are fewer', () => {
  expect(wallTiles(['a', 'b'], 5)).toEqual(['a', 'b', 'a', 'b', 'a'])
  expect(wallTiles([], 5)).toEqual([])
})

test('a decoration behind the card, tinted in the year\'s pair; nothing without art', () => {
  expect(render(<WrapBannerWall arts={[]} />).container).toBeEmptyDOMElement()
  const { container } = render(<WrapBannerWall arts={['https://x/a.png']} />)
  const wall = container.firstElementChild!
  expect(wall).toHaveAttribute('aria-hidden', 'true')
  expect(wall.querySelectorAll('img')).toHaveLength(48)
  expect(wall.querySelector('.mix-blend-color')).toHaveClass('bg-wrap-gradient')
})
