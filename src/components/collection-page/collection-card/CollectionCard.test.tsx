import { render, screen } from '@testing-library/react'
import CollectionCard, { COLLECTION_CARD } from './CollectionCard'

describe('CollectionCard', () => {
  it('is the library surface with the streak cards padding, one height in its row', () => {
    render(<CollectionCard className="xl:col-span-2">inside</CollectionCard>)
    const card = screen.getByText('inside')
    expect(card).toHaveClass('rounded-card', 'bg-bg-card', 'h-full', 'xl:col-span-2')
    expect(card).toHaveClass(...COLLECTION_CARD.split(' '))
    expect(card).not.toHaveClass('rounded-tile')
  })
})
