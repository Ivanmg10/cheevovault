import { fireEvent, render, screen } from '@testing-library/react'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { buildWrapView } from '@/utils/wrapView'
import WrapShareButton from './WrapShareButton'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('"Share your year" opens the dialog, which is not loaded before', async () => {
  render(<WrapShareButton view={view} />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Share your year' }))
  expect(await screen.findByRole('dialog', { name: 'Your year in one image' })).toBeInTheDocument()
})

test('the dialog closes with its corner button and the button stays', async () => {
  render(<WrapShareButton view={view} />)
  fireEvent.click(screen.getByRole('button', { name: 'Share your year' }))
  await screen.findByRole('dialog')
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.getByRole('button', { name: 'Share your year' })).toBeInTheDocument()
})
