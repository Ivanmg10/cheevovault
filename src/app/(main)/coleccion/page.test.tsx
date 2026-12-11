jest.mock('@/components/collection-page/CollectionPage', () => ({
  __esModule: true,
  default: () => <div data-testid="collection" />,
}))
jest.mock('@/lib/serverLanguage', () => ({ serverLanguage: jest.fn() }))

import { render, screen } from '@testing-library/react'
import Coleccion, { generateMetadata } from './page'
import { serverLanguage } from '@/lib/serverLanguage'
import { en } from '@/translations/en'
import { es } from '@/translations/es'

const language = serverLanguage as jest.Mock

test('is the player\'s collection', () => {
  render(<Coleccion />)
  expect(screen.getByTestId('collection')).toBeInTheDocument()
})

test('its title is in the reader\'s language, English when none was detected', async () => {
  language.mockResolvedValue('es')
  expect((await generateMetadata()).title).toBe(es.collectionPage.title)
  language.mockResolvedValue(null)
  expect((await generateMetadata()).title).toBe(en.collectionPage.title)
})

test('is private: nothing for a search engine to index', async () => {
  language.mockResolvedValue('en')
  expect((await generateMetadata()).robots).toEqual({ index: false, follow: false })
})
