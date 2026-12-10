import { fireEvent, render, screen } from '@testing-library/react'
import CoverScatter, { scatterAt } from './CoverScatter'

const point = (key: string, x: number, y: number) => ({ key, x, y, label: `${key}: ${y}, ${x}`, tip: <p>{`${key} tip`}</p>, cover: <span />, href: `/game/${key}` })

function draw() {
  return render(
    <CoverScatter
      label="Achievements and hours"
      xLabel="Hours"
      yLabel="Achievements"
      xMax="10 h"
      corners={{ topLeft: ['Pays off', 'many, few'], bottomRight: ['Absorbs', 'few, many'] }}
      points={[point('A', 600, 100), point('B', 0, 0), point('C', 150, 25)]}
    />,
  )
}

test('a square-root scale: 0 at the start, the top at the end, a quarter halfway', () => {
  expect(scatterAt(0, 100)).toBe(0)
  expect(scatterAt(100, 100)).toBe(1)
  expect(scatterAt(25, 100)).toBe(0.5)
  expect(scatterAt(5, 0)).toBe(0)
})

test('every point is a link named by its numbers, placed on both scales', () => {
  draw()
  expect(screen.getByRole('group', { name: 'Achievements and hours' })).toBeInTheDocument()
  const a = screen.getByRole('link', { name: 'A: 100, 600' })
  expect(a).toHaveAttribute('href', '/game/A')
  expect(a.style.left).toBe('calc(26px + 1 * (100% - 52px))')
  expect(a.style.bottom).toBe('calc(26px + 1 * (100% - 52px))')
  const c = screen.getByRole('link', { name: 'C: 25, 150' })
  expect(c.style.left).toBe('calc(26px + 0.5 * (100% - 52px))')
  expect(c.style.bottom).toBe('calc(26px + 0.5 * (100% - 52px))')
  expect(screen.getAllByRole('link')).toHaveLength(3)
})

test('looked at, a point says its tip and is the active one', () => {
  draw()
  const b = screen.getByRole('link', { name: 'B: 0, 0' })
  fireEvent.focus(b)
  expect(screen.getByRole('tooltip')).toHaveTextContent('B tip')
  expect(b).toHaveAttribute('data-active')
})

test('names the corners and the axes', () => {
  draw()
  for (const text of ['Pays off', 'many, few', 'Absorbs', 'few, many', 'Hours', 'Achievements', '10 h']) expect(screen.getByText(text)).toBeInTheDocument()
})
