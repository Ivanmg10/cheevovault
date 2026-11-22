import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapEnds from './WrapEnds'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

test('the first and the last unlock of the year, each with its game and its day', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  render(<WrapEnds view={view} />)
  expect(screen.getByText('Your first achievement of the year')).toBeInTheDocument()
  expect(screen.getByText('The last of the year')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(screen.getAllByRole('listitem')[0].querySelector('time')).toHaveAttribute('datetime', new Date(view.year.first![0] * 1000).toISOString())
})

test('an unlock of a game the snapshot does not list is left out, and with none the block is not drawn', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  const { container } = render(<WrapEnds view={{ ...view, snapshot: { ...view.snapshot, games: [] } }} />)
  expect(container).toBeEmptyDOMElement()
})

test('the achievement itself leads, its game under it; an unlock the snapshot does not name falls back to its game', () => {
  const snap = wrapSnapshot()
  const view = buildWrapView(snap, 'UTC')
  const first = view.year.first!
  const key = `${first[1]}:${first[2]}:${first[3]}`
  const { container, unmount } = render(<WrapEnds view={view} />)
  const item = screen.getAllByRole('listitem')[0]
  expect(item).toHaveTextContent(`Achievement ${first[3]}`)
  expect(item).toHaveTextContent(snap.games.find((g) => g.source === first[1] && g.id === first[2])!.title)
  expect(item.querySelector('img')).toHaveAttribute('src', expect.stringContaining('img.example/b'))
  unmount()
  const { named } = snap
  delete named[key]
  render(<WrapEnds view={buildWrapView({ ...snap, named }, 'UTC')} />)
  expect(screen.getAllByRole('listitem')[0]).not.toHaveTextContent('Achievement')
  expect(container).toBeDefined()
})
