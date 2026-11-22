import { render } from '@testing-library/react'
import WrapStoryReel, { reelRows } from './WrapStoryReel'

test('deals the covers into two rows of eight, again when there are fewer', () => {
  const [top, bottom] = reelRows(['a', 'b', 'c'])
  expect(top).toEqual(['a', 'b', 'c', 'a', 'b', 'c', 'a', 'b'])
  expect(bottom).toEqual(['c', 'a', 'b', 'c', 'a', 'b', 'c', 'a'])
})

test('no covers, no backdrop; with covers it is decoration only', () => {
  expect(render(<WrapStoryReel covers={[]} />).container).toBeEmptyDOMElement()
  const { container } = render(<WrapStoryReel covers={['https://x/a.png']} />)
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
})
