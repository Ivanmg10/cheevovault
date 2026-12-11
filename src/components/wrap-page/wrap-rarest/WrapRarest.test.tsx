import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapRarest from './WrapRarest'

beforeAll(() => jest.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') }))
afterAll(() => jest.useRealTimers())

test('the rarest has its badge, its rarity in the readers language with two decimals under one percent, and the others follow', () => {
  const { container } = render(<WrapRarest view={buildWrapView(wrapSnapshot(), 'UTC')} />)
  expect(screen.getByText('0.60 %')).toBeInTheDocument()
  expect(screen.getByText('of players have it')).toBeInTheDocument()
  expect(screen.getByText('Trapped in Time')).toBeInTheDocument()
  expect(screen.getByText('Also rare')).toBeInTheDocument()
  expect(screen.getByText('1.4 %')).toBeInTheDocument()
  expect(container.querySelectorAll('img').length).toBe(3)
})

test('with nothing rare there is no block', () => {
  const { container } = render(<WrapRarest view={buildWrapView(wrapSnapshot({ rarest: [] }), 'UTC')} />)
  expect(container).toBeEmptyDOMElement()
})
