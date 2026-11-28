import { render } from '@testing-library/react'
import WrapBannerYear, { yearTiles } from './WrapBannerYear'

test('deals the covers over the digits\' grid, a row shifted from the one above', () => {
  const tiles = yearTiles(['a', 'b', 'c', 'd'])
  expect(tiles).toHaveLength(32)
  expect(tiles[0]).toEqual({ src: 'a', x: 0, y: 0 })
  expect(tiles[8].src).not.toBe(tiles[0].src)
  expect(yearTiles([])).toEqual([])
})

test('the year is drawn as clipping text filled with the covers, and hidden from assistive tech', () => {
  const { container } = render(<WrapBannerYear year={2026} arts={['https://x/a.png']} />)
  const svg = container.querySelector('svg')!
  expect(svg).toHaveAttribute('aria-hidden', 'true')
  expect(svg.querySelector('text')).toHaveTextContent('2026')
  expect(svg.querySelectorAll('image')).toHaveLength(32)
  const clip = svg.querySelector('clipPath')!.getAttribute('id')
  expect(svg.querySelector('g')).toHaveAttribute('clip-path', `url(#${clip})`)
})

test('without art the digits are the year\'s pair alone', () => {
  const { container } = render(<WrapBannerYear year={2026} arts={[]} />)
  expect(container.querySelectorAll('image')).toHaveLength(0)
  expect(container.querySelector('g rect')).toHaveAttribute('opacity', '1')
})
