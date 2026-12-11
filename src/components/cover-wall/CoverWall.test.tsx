import { render } from '@testing-library/react'
import CoverWall, { wallTiles } from './CoverWall'

test('deals the covers in turn into the wall, again when there are fewer', () => {
  expect(wallTiles(['a', 'b'], 5)).toEqual(['a', 'b', 'a', 'b', 'a'])
  expect(wallTiles([], 5)).toEqual([])
})

test('a decoration behind the card, tinted in the accent; nothing without art', () => {
  expect(render(<CoverWall arts={[]} />).container).toBeEmptyDOMElement()
  const { container } = render(<CoverWall arts={['https://x/a.png']} />)
  const wall = container.firstElementChild!
  expect(wall).toHaveAttribute('aria-hidden', 'true')
  expect(wall.querySelectorAll('img')).toHaveLength(96)
  expect(wall.querySelector('.mix-blend-color')).toHaveClass('bg-accent')
})
