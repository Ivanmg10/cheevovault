import { fireEvent, render, screen } from '@testing-library/react'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { buildWrapView } from '@/utils/wrapView'
import WrapPageHero from './WrapPageHero'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('offers to watch the story again only when it is given a way to', () => {
  const { rerender } = render(<WrapPageHero view={view} />)
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  const onReplay = jest.fn()
  rerender(<WrapPageHero view={view} onReplay={onReplay} />)
  fireEvent.click(screen.getByRole('button', { name: 'Watch the story again' }))
  expect(onReplay).toHaveBeenCalledTimes(1)
})
