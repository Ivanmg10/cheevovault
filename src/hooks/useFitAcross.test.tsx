import { render } from '@testing-library/react'
import { fitAcross, useFitAcross } from './useFitAcross'

test('how many fit: whole ones only, the gap between them, at least one, all when unmeasured', () => {
  expect(fitAcross([100, 100, 100, 100], 320, 10)).toBe(3)
  expect(fitAcross([100, 100, 100, 100], 319, 10)).toBe(2)
  expect(fitAcross([100, 100], 50, 10)).toBe(1)
  expect(fitAcross([100, 100, 100], 0, 10)).toBe(3)
  expect(fitAcross([], 300, 10)).toBe(0)
})

function Row({ ratios }: { ratios: number[] }) {
  const [ref, n] = useFitAcross<HTMLUListElement>(ratios, 10)
  return (
    <ul ref={ref} data-n={n}>
      {ratios.slice(0, n).map((_, i) => <li key={i} />)}
    </ul>
  )
}

test('a row shows the items that fit its width at the first item\'s height, ', () => {
  const height = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(100)
  const width = jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
  const { container } = render(<Row ratios={[1, 1, 1, 1]} />)
  // 100 + 10 + 100 + 10 + 100 = 320 > 300: two fit.
  expect(container.querySelectorAll('li')).toHaveLength(2)
  height.mockRestore()
  width.mockRestore()
})

test('unmeasured (no height yet) every item shows', () => {
  const { container } = render(<Row ratios={[1, 1, 1]} />)
  expect(container.querySelectorAll('li')).toHaveLength(3)
})
