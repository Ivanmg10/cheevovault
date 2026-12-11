jest.mock('@/components/wrap-page/WrapPage', () => ({
  __esModule: true,
  default: ({ year }: { year: number }) => <div data-testid="wrap" data-year={year} />,
}))

import { render, screen } from '@testing-library/react'
import Wrap, { metadata } from './page'

const page = async (year: string) => render(await Wrap({ params: Promise.resolve({ year }) }))

test('is the player\'s wrap of that year', async () => {
  await page('2026')
  expect(screen.getByTestId('wrap')).toHaveAttribute('data-year', '2026')
})

test('a year with no colours, or no year at all, is not found', async () => {
  await expect(page('2040')).rejects.toThrow('NEXT_NOT_FOUND')
  await expect(page('abc')).rejects.toThrow('NEXT_NOT_FOUND')
  await expect(page('2026.5')).rejects.toThrow('NEXT_NOT_FOUND')
})

test('is private: nothing for a search engine to index', () => {
  expect(metadata.robots).toEqual({ index: false, follow: false })
})
