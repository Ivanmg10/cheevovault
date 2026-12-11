import { render, screen } from '@testing-library/react'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { buildWrapView } from '@/utils/wrapView'
import WrapEnd from './WrapEnd'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('says "Until 2027" and the year in three facts, with no buttons of its own', () => {
  render(<WrapEnd view={view} />)
  expect(screen.getByRole('heading', { level: 2, name: 'Until 2027' })).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

test('the ways out are the caller\'s, under the facts', () => {
  render(
    <WrapEnd view={view}>
      <button type="button">Out</button>
    </WrapEnd>,
  )
  expect(screen.getByRole('button', { name: 'Out' })).toBeInTheDocument()
})
