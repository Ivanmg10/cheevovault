import { render, screen, within } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapFinished from './WrapFinished'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('counts every 100 % of the year and lists them top to bottom in a box that scrolls and takes the keyboard', () => {
  render(<WrapFinished view={view} />)
  const box = screen.getByRole('region', { name: 'Fully finished, In order of date' })
  expect(box).toHaveAttribute('tabindex', '0')
  expect(box.className).toContain('overflow-y-auto')
  expect(within(box).getAllByRole('listitem')).toHaveLength(4)
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('4games at 100 %')
})

test('each one wears what finished it, with its day and platform, in order of date', () => {
  render(<WrapFinished view={view} />)
  const items = screen.getAllByRole('listitem').map((li) => li.textContent ?? '')
  expect(items[0]).toContain('Steam')
  expect(items.map((t) => ['Perfect', 'Mastery', 'Completed', 'Platinum'].find((k) => t.includes(k)))).toEqual(['Perfect', 'Mastery', 'Completed', 'Platinum'])
})

test('in a platform chapter it lists only that platform, under its name; a platform with none draws nothing', () => {
  render(<WrapFinished view={view} source="ra" />)
  const box = screen.getByRole('region', { name: 'Fully finished on RetroAchievements, In order of date' })
  expect(within(box).getAllByRole('listitem')).toHaveLength(2)
  const { container } = render(<WrapFinished view={view} source="xbox" />)
  expect(container).toBeEmptyDOMElement()
})
