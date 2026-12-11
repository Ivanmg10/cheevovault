import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapPlace from './WrapPlace'

test('the first comparison is the title with its share in the years ink; the others are lines; nobody is named', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  render(<WrapPlace view={view} />)
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('More achievements than 97 % of CheevoVault players')
  expect(screen.getByText('97 %')).toHaveClass('text-wrap-ink')
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['A longer streak than 88 % of them', 'More games finished than 61 % of them'])
  expect(screen.getByText(/naming no one/)).toBeInTheDocument()
})

test('without comparisons the block is not drawn', () => {
  const { container } = render(<WrapPlace view={buildWrapView(wrapSnapshot({ comparisons: {} }), 'UTC')} />)
  expect(container).toBeEmptyDOMElement()
})

test('when achievements are not compared the first one that is leads', () => {
  const view = buildWrapView(wrapSnapshot({ comparisons: { points: { value: 9, percent: 55.9, players: 30 } } }), 'UTC')
  render(<WrapPlace view={view} />)
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('More Vault Points than 55 % of them')
})
